require("dotenv").config();
const Models=require('../model/index')
const helper=require('../helper/validation')
const commonHelper=require('../helper/commonHelper')
const jwt=require("jsonwebtoken")
const Joi=require("joi")
const argon2=require("argon2")
const otpManager = require("node-twillo-otp-manager")(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  process.env.TWILIO_SERVICE_SID
);
module.exports={
    adminLogin:async(req,res)=>
    {
        try
       { 
        const schema=Joi.object({
            email:Joi.string().required(),
            password:Joi.string().required()
        });
        const payload=await helper.validationJoi(req.body,schema);
        const{email,password}=payload;
        const hash=await argon2.hash(password);
        const admin=await Models.userModel.create({
             email,
             password:hash,
            role:3
           
        });
        const token=jwt.sign({id:admin.id},process.env.SECRET_KEY)
        return res.status(200).json({message:"ADMIN LOGIN!",admin,token})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
    },
    profileCreated:async(req,res)=>
    {
        try
        {
           const schema=Joi.object({
            firstName:Joi.string().required(),
            lastName:Joi.string().required(),
            phoneNumber:Joi.string().required(),
            Bio:Joi.string().required(),
            countryCode:Joi.string().required()
           });
           const payload=await helper.validationJoi(req.body,schema);
           const{firstName,lastName,phoneNumber,Bio,countryCode}=payload;
           const admin=await Models.userModel.create({
               firstName,lastName,phoneNumber,Bio,countryCode
           })
           return res.status(200).json({message:"ADMIN PROFILE COMPLETED",admin})
        }
        catch(error)
        {
            console.log(error);
            return res.status(500).json({message:"ERROR",error})
        }
    },
    EditProfile:async(req,res)=>
    {
        try
        {
          const adminId=req.user.id;
          const{firstName,lastName,email,Bio,phoneNumber}=req.body
          const admin=await Models.userModel.findOne({where:{id:adminId,role:3}})
          if(!admin)
          {
            return res.status(404).json({message:"ADMIN NOT FOUND!"})
          }
          await Models.userModel.update({firstName,lastName,email,Bio,phoneNumber},{where:{id:adminId}})
          const update=await Models.userModel.findOne({where:{id:adminId}})
          return res.status(200).json({message:"PROFILE UPDATED!",update})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    adminlogOut:async(req,res)=>
    {
        try
        {
           const adminId=req.body;
           const admin=await Models.userModel.findOne({where:{id:adminId}})
           if(!admin)
           {
            return res.status(404).json({message:"ADMIN NOT FOUND!"})
           }
           await Models.userModel.update({deviceToken:null},{id:adminId})
           const update=await Models.userModel.findOne({where:{id:adminId}})
           return res.status(200).json({message:"LOGOUT sccessfully!",update})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    passwordChange:async(req,res)=>
    {
        try
        {
          const adminId=req.user.id;
           const schema = Joi.object({
        oldpassword: Joi.string().required(),
        newpassword: Joi.string().min(6).required(),
        confirmPassword: Joi.string().valid(Joi.ref("newpassword")).required(),
      });
      const payload=await helper.validationJoi(req.body,schema)
      const{oldpassword,newpassword}=payload;
      const admin=await Models.userModel.findOne({where:{id:adminId,role:3}})
      if(!admin)
      {
        return res.status(404).json({message:"ADMIN NOT FOUND!"})
      }
       const validpassword = await argon2.verify(
        admin.password,
        oldpassword.trim()
      );
      console.log("<<<<<<",oldpassword)
      console.log(">>>>",admin.password)
      console.log("<><><>",validpassword)
      if (!validpassword) {
        return res.status(404).json({ message: "INVALID PASSWORD" });
      }
      const hashedPassword = await argon2.hash(newpassword, {
        type: argon2.argon2id,
        memoryCost: 2 ** 16,
        timeCost: 3,
        parallelism: 1,
      });
      console.log(newpassword)
      const existadmin = await Models.userModel.update(
        { password: hashedPassword },
        { where: { id: adminId} }
      );
      return res.status(200).json({ message: "PASSWORD CHANGED!", existadmin });

        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    Bookingfetch:async(req,res)=>
    {
        try
        {
          const booking=await Models.BookingModel.findAll()
          return res.status(200).json({message:"BOOKINGS:",booking})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    getBooking:async(req,res)=>
    {
        try
        {
         const{id}=req.body;
          const booking=await Models.BookingModel.findOne({where:{id}})
          if(!booking)
          {
            return res.status(404).json({message:"BOOKING NOT FOUND!"})
          }
          return res.status(200).json({message:"BOOKING:",booking})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    destroyBooking:async(req,res)=>
    {
         try
         {
           const{bookingId}=req.body;
           const booking=await Models.BookingModel.findOne({where:{id:bookingId}})
           if(!booking)
           {
            return res.status(404).json({message:"BOOKING NOT FOUND!"})
           }
           await Models.BookingModel.destroy({where:{id:bookingId}})
         const update=await Models.BookingModel.findOne({where:{id:bookingId}})
            return res.status(200).json({message:"BOOKING DELETE SUCCESSFULLY!",update})
         }
         catch(error)
         {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
         }
    },
    faqCreation:async(req,res)=>
    {
    try
    {
      const schema=Joi.object({
        question:Joi.string().required(),
        answer:Joi.string().required()
      });
      const payload=await helper.validationJoi(req.body,schema);
      const faq=await Models.faqModel.create({
        question:payload.question,
        answer:payload.answer
      });
      return res.status(200).json({message:"Faq creation",faq})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
    },
    contact:async(req,res)=>
    {
        try
        {
           const schema=Joi.object({
            name:Joi.string().required(),
            email:Joi.string().required(),
            phoneNumber:Joi.string().required(),
            countryCode:Joi.string().required(),
            message:Joi.string().required()
           });
           const payload=await helper.validationJoi(req.body,schema);
           const{name,email,phoneNumber,countryCode,message}=payload;
           const contact=await Models.contactUsModel.create({
            name,email,phoneNumber,countryCode,message
           });
           return res.status(200).json({message:"CONTACT FORM CREATED",contact});
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    userFetch:async(req,res)=>
    {
        try
        {
          const user=await Models.userModel.findAll({where:{role:1}})
          if(!user)
          {
            return res.status(404).json({message:"USER NOT FOUND!"})
          }
          return res.status(200).json({message:"FEATCH USER",user})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    userDelete:async(req,res)=>
    {
       try
       {
         const {id}=req.body;
         const user=await Models.userModel.findOne({where:{id}})
         if(!user)
         {
            return res.status(404).json({message:"USER NOT FOUND!"})
         }
         await Models.userModel.destroy({where:{id}})
         const userDelete=await Models.userModel.findOne({where:{id}})
         return res.status(200).json({message:"USER DELETE!",userDelete})
       }
       catch(error)
       {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
       }
    },
    userView:async(req,res)=>
    {
        try
        {
           const{id}=req.body;
           const user=await Models.userModel.findOne({where:{id}})
           if(!user)
           {
            return res.status(404).json({message:"USER NOT FOUND!"})
           }
           return res.status(200).json({message:"USER FOUND!",user})
        }
        catch(error)
        {
            console.log(error);
            return res.status(500).json({message:"ERROR",error})
        }
    },
    driverFetch:async(req,res)=>
    {
        try{
            const driver=await Models.userModel.findAll({where:{role:2}})
            if(!driver)
            {
                return res.status(404).json({message:"DRIVER NOT FOUND!"})
            }
            return res.status(200).json({message:"DRIVER FETCH",driver})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    dashBoardDetails:async(req,res)=>
    {
        try
        {
          const user=await Models.userModel.count({where:{role:1}})
          const booking=await Models.BookingModel.count()
          const driver=await Models.userModel.count({where:{role:2}})
          return res.status(200).json({message:"COUNT:",user,booking,driver})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    driverView:async(req,res)=>
    {
        try
        {
          const{driverId}=req.body;
          const driver=await Models.userModel.findOne({where:{id:driverId,role:2}})
          if(!driver)
          {
            console.log(driver)
            return res.status(404).json({message:"DRIVER FETCH:",driver})
          }
          return res.status(200).json({message:"DRIVER VIEW:",driver})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    driverDelete:async(req,res)=>
    {
        try
        {
           const{driverId}=req.body;
           const driver=await Models.userModel.findOne({where:{id:driverId,role:2}})
           if(!driver)
           {
            return res.status(404).json({message:"DRIVER NOT FOUND!"})
           }
           await Models.userModel.destroy({where:{id:driverId}})
           const driverDelete=await Models.userModel.findOne({where:{id:driverId}})
           return res.status(200).json({message:"DRIVER DELETED!",driverDelete})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    }
}