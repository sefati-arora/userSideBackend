const Models=require("../model/index")
const helper=require('../helper/validation')
const commonHelper=require('../helper/commonHelper')
const Joi=require("joi")

module.exports={
    vehicleDetail:async(req,res)=>
    {
        try
        {
            const driverId=req.user.id;
            if(!driverId)
            {
                return res.status(404).json({message:"DRIVER NOT FOUND!"})
            }
            const schema=Joi.object({
                vehicleBrand:Joi.string().required(),
                vehicleModel:Joi.string().required(),
                vehicleNumber:Joi.string().required(),
                vehicleYear:Joi.string().required(),
                vehicleColor:Joi.string().required()
            })
            const payload=await helper.validationJoi(req.body,schema)
            const{vehicleBrand,vehicleModel,vehicleNumber,vehicleYear,vehicleColor}=payload;
            const file=req.files?.file;
            const path=await commonHelper.fileUpload(file);
            const vehicle=await  Models.vehicleDetailModel.create({
                vehicleBrand,vehicleModel,vehicleNumber,vehicleYear,vehicleColor,RegistrationDoc:path,DrivingLicence:path
            })
            return res.status(200).json({message:"VEHICLE DETAILS:",vehicle})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    rideCount:async(req,res)=>
    {
        try
        {
           const{driverId}=req.body.driverId;
           const driver=await Models.userModel.findOne({where:{id:driverId,role:2}})
           if(!driver)
           {
            return res.status(404).json({message:"NO DRIVER!"})
           }
           const totalRide=await Models.BookingModel.count({where:{driverId}})
           return res.status(200).json({message:"TOTAL RIDE:",totalRide})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    },
    updateDriverStatus:async(req,res)=>
    {
        try
        {
           const driverId=req.body.driverId;
          const driver=await Models.userModel.findOne({where:{id:driverId,role:2}})
          if(!driver)
          {
            return res.status(404).json({message:"DRIVER NOT FOUND!"})
          }
          if(driver.status==0)
          {
            await Models.userModel.update({status:1},{where:{id:driverId}})
          }
          else if(driver.status==1)
          {
            await Models.userModel.update({status:0},{where:{id:driverId}})
          }
          else
          {
           return res.status(400).json({ message: "INVALID DRIVER STATUS" });
          }
          return res.status(200).json({message:"DRIVER STATUS UPDATE!"})
        }
        catch(error)
        {
            console.log(error)
            return res.status(500).json({message:"ERROR",error})
        }
    }
}