const Sequelize=require("sequelize");
const sequelize=require('../config/connectdb').sequelize;
module.exports=
{
    userModel:require('./userModel')(Sequelize,sequelize,Sequelize.DataTypes),
    BookingModel:require('./BookingModel')(Sequelize,sequelize,Sequelize.DataTypes),
    reviewModel:require('./reviewModel')(Sequelize,sequelize,Sequelize.DataTypes),
    transactionModel:require('./transactionModel')(Sequelize,sequelize,Sequelize.DataTypes),
    notificationModel:require('./notificationModel')(Sequelize,sequelize,Sequelize.DataTypes),
    blockModel:require('./blockModel')(Sequelize,sequelize,Sequelize.DataTypes),
    reportModel:require('./reportModel')(Sequelize,sequelize,Sequelize.DataTypes),
    contactUsModel:require('./contactUsModel')(Sequelize,sequelize,Sequelize.DataTypes),
    faqModel:require('./faqModel')(Sequelize,sequelize,Sequelize.DataTypes),
    vehicleDetailModel:require('./vehicleDetailModel')(Sequelize,sequelize,Sequelize.DataTypes),
    messageModel:require('./messageModel')(Sequelize,sequelize,Sequelize.DataTypes),
    chatConstantModel:require('./chatConstantModel')(Sequelize,sequelize,Sequelize.DataTypes)
}