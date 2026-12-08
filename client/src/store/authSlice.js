import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../api/axios";

const savedUser = localStorage.getItem("user");

const initialState ={
    user: savedUser? JSON.parse(savedUser) :null,
    token: localStorage.getItem("token"),
    status:"idle",
    error:null
}

export const registerUser = createAsyncThunk("auth/register",
    async (formData,{rejectWithValue})=>{
        try{
            const res = await api.post("/auth/register",formData);
            return res.data;
        }catch(err){
           return rejectWithValue(getErrorMessage(err, "Registration failed"));
        }
    }
)

export const loginUser = createAsyncThunk("auth/login",
    async(credentials,{rejectWithValue})=>{
        try{
            const res = await api.post("/auth/login",credentials);
            return res.data;
        }catch(err){
           return rejectWithValue(getErrorMessage(err, "Login failed"));
        }
    }
)

const saveSession = (state,payload)=>{
    state.status="idle";
    state.error = null;
    state.user= payload.data;
    state.token = payload.token;
    localStorage.setItem("token",payload.token);
    localStorage.setItem("user",JSON.stringify(payload.data));
}


const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state){
        state.user = null;
        state.token= null;
        state.status="idle";
        state.error = null;
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    },
    clearError(state){
        state.error = null;
    }
  },
  extraReducers:(builder)=>{
    builder
    .addCase(registerUser.pending,(state)=>{
        state.status="loading";
        state.error= null;
    })
    .addCase(registerUser.fulfilled,(state,action)=>{
        saveSession(state,action.payload);
    })
    .addCase(registerUser.rejected,()=>{
        state.status="failed";
        state.error = action.payload || "Registration failed";
    })
    .addCase(loginUser.pending,(state)=>{
        state.status="loading";
        state.error=null;
    })
    .addCase(loginUser.fulfilled,(state,action)=>{
        saveSession(state,action.payload);
    })
    .addCase(loginUser.rejected,(state,action)=>{
        state.status="failed";
        state.error=action.payload|| "Login failed"
    });
  }
});

export const {logout,clearError} = authSlice.actions;
export default authSlice.reducer;

