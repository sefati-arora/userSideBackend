const express=require("express");
const app=express();
const fileUpload= require("express-fileupload");
const PORT=4001;
const connectDB=require('./config/connectdb');
require('./model/index');
const swaggerUi = require("swagger-ui-express");
const router=require("./router/userRouter")
const index=require('./router/index')
const path=require("path")
const cors = require("cors");

app.use(cors("*"));
 app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
  
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"));
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
  })
);
const swaggerOptions = {
    explorer: true,
    swaggerOptions: {
      urls: [
        { url: "/api", name: "User API" },
      ],
    },
  };
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(null, swaggerOptions));
connectDB.connectDB();
app.use("/",index);
app.use('/api',router);
app.get('/',(req,res)=>
{
    res.send("SERVER CREATED FOR TASK!")
});
app.listen(PORT,()=>
{
    console.log(`server created at http://localhost:${PORT}`)
})