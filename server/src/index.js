require("dotenv").config();
const express = require("express")
const cors = require("cors")
const connectDB = require("./config/db")
const User = require("./models/User")
const authRouter = require("./routes/auth")
const postRouter =  require("./routes/posts");
const auth = require("./middleware/auth")


const app = express();
app.set("trust proxy", 1)
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins } : undefined));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/api/auth",authRouter)
app.use("/api/posts",auth,postRouter);


app.get("/api/health",(req,res)=>{
res.json({ok:true})
})

app.get("/api/me",auth,async(req,res)=>{
    try{
        const user = await User.findById(req.userId).select("-password");
        res.json({ status: "success", data: user });
    }
    catch(err){
        console.log("err",err);
       res.status(500).json({ status: "error", message: "Server error" });
    }
})

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });