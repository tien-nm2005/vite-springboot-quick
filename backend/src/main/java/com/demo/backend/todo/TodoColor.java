package com.demo.backend.todo;

/**
 * Fixed palette for the optional single color of a todo. Requests use the lowercase names below.
 * {@link #NONE} is the explicit "no color" value: in an update it clears the color (a plain null means
 * "unchanged"), and in the list filter it selects todos without a color.
 */
public final class TodoColor {

    public static final String PALETTE_REGEX = "red|orange|yellow|green|blue|purple";
    public static final String NONE = "none";

    private TodoColor() {}

    /** True for a palette color or {@link #NONE}; used to validate the list filter parameter. */
    static boolean isFilterValue(String color) {
        return NONE.equals(color) || color.matches(PALETTE_REGEX);
    }
}
