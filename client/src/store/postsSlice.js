import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../api/axios";



export const generatePost = createAsyncThunk(
  "posts/generate",
  async (input, { rejectWithValue }) => {
    try {
      const res = await api.post("/posts/generate", input, { timeout: 60000 });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Failed to generate the post"));
    }
  }
);

const postsSlice = createSlice({
  name: "posts",
  initialState: {
    current: null,
    generateStatus: "idle", // idle | loading | failed
    generateError: null,
  },
  reducers: {
    clearGenerateError(state) {
      state.generateError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(generatePost.pending, (state) => {
        state.generateStatus = "loading";
        state.generateError = null;
      })
      .addCase(generatePost.fulfilled, (state, action) => {
        state.generateStatus = "idle";
        state.current = action.payload;
      })
      .addCase(generatePost.rejected, (state, action) => {
        state.generateStatus = "failed";
        state.generateError = action.payload;
      });
  },
});

export const { clearGenerateError } = postsSlice.actions;
export default postsSlice.reducer;