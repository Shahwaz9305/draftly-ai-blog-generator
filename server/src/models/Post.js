const mongoose = require("mongoose");
const postSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },
    title:{
        type:String,
        default:"Untitled",
    },
    topic:{
        type:String,
    },
    tone:{
        type:String,
    },
    audience:{type: String}, 
    length:{
        type:Number,
    },
    content:{
        type:String,
        default:"",
    },
    status:{
        type:String,
        enum:["draft","published"],
        default: "draft"
    },
},{timestamps:true});

const Post = mongoose.model("Post",postSchema);
module.exports= Post;