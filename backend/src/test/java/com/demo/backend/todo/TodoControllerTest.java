package com.demo.backend.todo;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
class TodoControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TodoRepository repository;

    @BeforeEach
    void clean() {
        repository.deleteAll();
    }

    @Test
    void createListUpdateDelete() throws Exception {
        String body = mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"  Write tests  \"}"))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.title").value("Write tests"))
                .andExpect(jsonPath("$.completed").value(false))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(body, "$.id");

        mvc.perform(get("/api/todos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mvc.perform(patch("/api/todos/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.title").value("Write tests"));

        mvc.perform(delete("/api/todos/{id}", id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/todos/{id}", id)).andExpect(status().isNotFound());
    }

    @Test
    void AC_17_1_search_returns_only_todo_whose_title_contains_query() throws Exception {
        createTodo("{\"title\":\"Alice\"}");
        createTodo("{\"title\":\"Bob\"}");
        createTodo("{\"title\":\"Charlie\"}");

        mvc.perform(get("/api/todos").param("title", "ali"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Alice"));
    }

    @Test
    void AC_17_2_empty_title_query_returns_all_todos() throws Exception {
        createTodo("{\"title\":\"Alice\"}");
        createTodo("{\"title\":\"Bob\"}");

        mvc.perform(get("/api/todos").param("title", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void AC_17_3_query_without_matches_returns_empty_array() throws Exception {
        createTodo("{\"title\":\"Alice\"}");

        mvc.perform(get("/api/todos").param("title", "xyz"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void rejectsBlankTitle() throws Exception {
        mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists());
    }

    @Test
    void returnsProblemDetailForMissingTodo() throws Exception {
        mvc.perform(get("/api/todos/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Todo 999999 not found"));
    }

    @Test
    void AC_19_1_createWithColorReturnsColor() throws Exception {
        mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Plan\",\"color\":\"red\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value("red"));
    }

    @Test
    void AC_19_2_createWithoutColorReturnsNullColor() throws Exception {
        mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Plan\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value(nullValue()));
    }

    @Test
    void AC_19_3_createWithColorOutsidePaletteIsRejected() throws Exception {
        for (String color : new String[] {"pink", "#ff0000"}) {
            mvc.perform(post("/api/todos")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"Plan\",\"color\":\"" + color + "\"}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.color").exists());
        }
    }

    @Test
    void AC_19_4_listIncludesColorOfEachTodo() throws Exception {
        mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Plan\",\"color\":\"blue\"}"))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/todos"))
                .andExpect(jsonPath("$[0].color").value("blue"));
    }

    @Test
    void AC_19_5_updateSetsColorAndKeepsTitle() throws Exception {
        Integer id = createTodo("{\"title\":\"Plan\"}");

        mvc.perform(patch("/api/todos/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"color\":\"green\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.color").value("green"))
                .andExpect(jsonPath("$.title").value("Plan"));
    }

    @Test
    void AC_19_6_updateWithNoneClearsColor() throws Exception {
        Integer id = createTodo("{\"title\":\"Plan\",\"color\":\"green\"}");

        mvc.perform(patch("/api/todos/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"color\":\"none\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.color").value(nullValue()));
    }

    @Test
    void AC_19_7_updateOfCompletedLeavesColorUnchanged() throws Exception {
        Integer id = createTodo("{\"title\":\"Plan\",\"color\":\"purple\"}");

        mvc.perform(patch("/api/todos/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.color").value("purple"));
    }

    @Test
    void AC_19_8_updateWithColorOutsidePaletteLeavesTodoUnchanged() throws Exception {
        Integer id = createTodo("{\"title\":\"Keep\",\"color\":\"blue\"}");

        mvc.perform(patch("/api/todos/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"color\":\"pink\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/todos/{id}", id))
                .andExpect(jsonPath("$.color").value("blue"))
                .andExpect(jsonPath("$.title").value("Keep"));
    }

    @Test
    void AC_19_9_listFiltersByColor() throws Exception {
        createTodo("{\"title\":\"Red\",\"color\":\"red\"}");
        createTodo("{\"title\":\"Blue\",\"color\":\"blue\"}");
        createTodo("{\"title\":\"None\"}");

        mvc.perform(get("/api/todos").param("color", "red"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Red"));
    }

    @Test
    void AC_19_10_listCombinesColorWithStatus() throws Exception {
        createTodo("{\"title\":\"Red active\",\"color\":\"red\"}");
        Integer redDone = createTodo("{\"title\":\"Red done\",\"color\":\"red\"}");
        createTodo("{\"title\":\"Blue active\",\"color\":\"blue\"}");
        mvc.perform(patch("/api/todos/{id}", redDone)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\":true}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/todos").param("color", "red").param("status", "ACTIVE"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Red active"));
    }

    @Test
    void AC_19_11_listWithoutColorParameterReturnsAllTodos() throws Exception {
        createTodo("{\"title\":\"Red\",\"color\":\"red\"}");
        createTodo("{\"title\":\"Blue\",\"color\":\"blue\"}");
        createTodo("{\"title\":\"None\"}");

        mvc.perform(get("/api/todos").param("status", "ALL"))
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void AC_19_12_listWithUnknownColorIsRejected() throws Exception {
        mvc.perform(get("/api/todos").param("color", "pink"))
                .andExpect(status().isBadRequest());
    }

    private Integer createTodo(String body) throws Exception {
        String response = mvc.perform(post("/api/todos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }
}
