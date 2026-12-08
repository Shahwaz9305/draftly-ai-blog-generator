const rateLimit = require("express-rate-limit")

const generateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 2,
    standardHeaders:true,
    legacyHeaders:false,
    
    keyGenerator:(req)=>String(req.userId),

    message: {
    status: "error",
    message: "Too many requests, please wait a minute.",
  },
})

module.exports = { generateLimiter };