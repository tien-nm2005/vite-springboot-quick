"""Derive Teamflow matrix jobs from a PR and passing IDs from actual test reports."""

import json
import os
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET


def plan(body):
    lines = [line.strip() for line in body.splitlines()]
    markers = [s for s in lines if s.startswith("Teamflow v4 ")]
    declarations = [s for s in lines if s.startswith("Teamflow AC ")]
    if len(markers) != 1 or len(declarations) != 1:
        raise ValueError("Expected one G2 marker and one Teamflow AC declaration")
    match = re.fullmatch(r"Teamflow v4 US-([1-9]\d*) G2 ([0-9a-f]{64})", markers[0])
    if not match or f"Closes #{match[1]}" not in lines:
        raise ValueError("Invalid G2 marker or linked issue")
    ids = declarations[0].split()[2:]
    if not 1 <= len(ids) <= 60 or len(ids) != len(set(ids)):
        raise ValueError("Missing, duplicate or excessive AC identifiers")
    if not all(re.fullmatch(rf"AC-{match[1]}\.[1-9][0-9]*", ac) for ac in ids):
        raise ValueError("AC identifiers must belong to the linked issue")
    return ids, match[2][:12]


def java_cases(reports):
    for path in reports:
        for case in ET.parse(path).iter("testcase"):
            name = case.get("name", "")
            method = re.match(r"AC_([0-9]+)_([0-9]+)_", name)
            title = re.match(r"(AC-[0-9]+\.[0-9]+)\s", name)
            if method or title:
                ac = f"AC-{method[1]}.{method[2]}" if method else title[1]
                yield ac, not any(c.tag in ("skipped", "failure", "error") for c in case)


def browser_cases(suite):
    for child in suite.get("suites", []):
        yield from browser_cases(child)
    for spec in suite.get("specs", []):
        title = re.match(r"(AC-[0-9]+\.[0-9]+)\s", spec["title"])
        if not title:
            continue
        tests = spec["tests"]
        ok = bool(tests) and all(
            t["expectedStatus"] == "passed"
            and t["status"] == "expected"
            and t["results"]
            and all(r["status"] == "passed" for r in t["results"])
            for t in tests
        )
        yield title[1], ok


def collect(ids, reports, browser):
    if browser.get("errors"):
        raise ValueError("Playwright reported suite errors")
    seen = {ac: [] for ac in ids}
    for source, cases in (("Surefire", java_cases(reports)), ("Playwright", browser_cases(browser))):
        for ac, passed in cases:
            if ac in seen:
                seen[ac].append(passed)
                print(ac, source, "passed" if passed else "unsuccessful")
    for ac, results in seen.items():
        if not results:
            print(f"::warning::No executed test matched {ac}")
    return [ac for ac, results in seen.items() if results and all(results)]


def main():
    pr = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())["pull_request"]
    ids, key = plan(pr["body"])
    if sys.argv[1] == "plan":
        values = {"ids": json.dumps(ids), "key": key}
    elif sys.argv[1] == "collect":
        reports = Path("backend/target/surefire-reports").glob("TEST-*.xml")
        browser = Path(os.environ["RUNNER_TEMP"]) / "teamflow-playwright.json"
        passed = collect(ids, reports, json.loads(browser.read_text()))
        values = {"passed": json.dumps(passed)}
    else:
        raise ValueError("Expected plan or collect")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        for name, value in values.items():
            print(f"{name}={value}", file=output)


if __name__ == "__main__":
    main()
