const Sequelize=require("sequelize");
const sequelize=new Sequelize("userSide","root","password",
    {
        host:"localhost",
        dialect:"mysql"
    }
);
const connectDB=async()=>
{
    await sequelize.authenticate().then(
        async()=>
        {
            await sequelize.sync({alter:false})
            console.log("DB connected successfully!")
        }
    )
    .catch((error)=>
    {
        console.log("error while connecting DB",error)
    })
}
module.exports=
{
    connectDB:connectDB,
    sequelize:sequelize
}