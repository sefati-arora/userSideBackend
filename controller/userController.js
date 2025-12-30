require("dotenv").config();
const Models = require("../model/index");
const helper = require("../helper/validation");
const Joi = require("joi");
const jwt = require("jsonwebtoken");
const commonHelper = require("../helper/commonHelper");
const stripe = require("stripe")(process.env.STRIPE_SK);
const otpManager = require("node-twillo-otp-manager")(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  process.env.TWILIO_SERVICE_SID
);
const { literal } = require("sequelize");

function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
module.exports = {
  login: async (req, res) => {
    try {
      const schema = Joi.object({
        phoneNumber: Joi.string().required(),
        countryCode: Joi.string().required(),
      });
      const payload = await helper.validationJoi(req.body, schema);
      const { phoneNumber, countryCode } = payload;
      const customer = await stripe.customers.create({
        description: "anything",
        phone: phoneNumber,
      });
      const user = await Models.userModel.create({
        phoneNumber,
        countryCode,
        customerId: customer.id,
      });
      const phone = payload.countryCode + payload.phoneNumber;
      const response = await otpManager.sendOTP(phone);
      console.log(response);
      const token = jwt.sign({ id: user.id }, process.env.SECRET_KEY);
      return res
        .status(200)
        .json({ message: "LOGIN SUCCESSFULLY!", user, token });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  createProfile: async (req, res) => {
    try {
      const userId = req.user.id;
      const { firstName, lastName, email, Bio, role, deviceToken, isOnline } =
        req.body;
      const user = await Models.userModel.findOne({ where: { id: userId } });
      if (!user) {
        return res.status(404).json({ message: "USER NOT FIND!" });
      }
      const file = req.files?.profileImage;
      const path = await commonHelper.fileUpload(file);
      const userCreate = await Models.userModel.update(
        {
          firstName,
          lastName,
          email,
          Bio,
          role,
          profileImage: path,
          deviceToken,
          isOnline,
        },
        { where: { id: userId } }
      );
      return res
        .status(200)
        .json({ message: "USER PROFILE COMPLETED!", userCreate });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  editProfile: async (req, res) => {
    try {
      const userId = req.user.id;
      console.log("userId", userId);
      const { firstName, lastName, email, Bio, phoneNumber, countryCode } =
        req.body;
      const user = await Models.userModel.findOne({ where: { id: userId } });
      if (!user) {
        return res.status(404).json({ message: "USER NOT FOUND" });
      }
      let profilepath = user.profileImage;
      if (req.files?.profileImage) {
        const file = req.files.profileImage;
        profilepath = await commonHelper.fileUpload(file);
      }
      await Models.userModel.update(
        {
          firstName,
          lastName,
          email,
          Bio,
          profileImage: profilepath,
          phoneNumber,
          countryCode,
        },
        { where: { id: userId } }
      );
      const update = await Models.userModel.findOne({ where: { id: userId } });
      return res.status(200).json({ message: "USER PROFILE EDITED!", update });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  logOut: async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await Models.userModel.findOne({ where: { id: userId } });
      if (!user) {
        return res.status(404).json({ message: "USER NOT FOUND!" });
      }
      await Models.userModel.update(
        { deviceToken: null },
        { where: { id: userId } }
      );
      const Update = await Models.userModel.findOne({ where: { id: userId } });
      return res.status(200).json({ messsage: "USER LOGOUT!", Update });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  clearNotification: async (req, res) => {
    try {
      const { notificationId } = req.body;
      const notify = await Models.notificationModel.findOne({
        where: { id: notificationId },
      });
      if (!notify) {
        return res
          .status(404)
          .json({ message: "YOU DON'T HAVE NOTIFICATIONS" });
      }
      await Models.notificationModel.destroy({ where: { id: notificationId } });
      const update = await Models.notificationModel.findOne({
        where: { id: notificationId },
      });
      return res.status(200).json({ message: "NOTIFICATION DESTROY!", update });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
  blockUser: async (req, res) => {
    try {
      const schema = Joi.object({
        blockedBy: Joi.string().required(),
        blockedTo: Joi.string().required(),
      });
      const payload = await helper.validationJoi(req.body, schema);
      const { blockedBy, blockedTo } = payload;
      const block = await Models.blockModel.create({
        blockedBy,
        blockedTo,
      });
      return res.status(200).json({ message: "BLOCK LIST", block });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  reportCreate: async (req, res) => {
    try {
      const schema = Joi.object({
        reportFrom: Joi.string().required(),
        reportTo: Joi.string().required(),
      });
      const payload = await helper.validationJoi(req.body, schema);
      const report = await Models.reportModel.create({
        reportFrom: payload.reportFrom,
        reportTo: payload.reportTo,
      });
      return res
        .status(200)
        .json({ message: "Report created on someone's profile", report });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  bookingCreation: async (req, res) => {
    const driverId = req.user.id;
    const userLatitude = req.user.latitude;
    const userLongitude = req.user.longitude;
    const phoneNumber = req.user.phoneNumber;
    const countryCode = req.user.countryCode;
    const {
      pickUpLocation,
      pickUpLatitude,
      pickUpLongitude,
      dropLocation,
      dropLatitude,
      dropLongitude,
      select,
      passenger,
    } = req.body;

    try {
      const notificaton = await Models.notificationModel.create({
        receiverId: req.user.id,
        message: "BOOKING CREATED!",
      });
      console.log("BOOKING NOTIFICATION", notificaton);

      //.........DRIVER FIND FOR YOUR RIDE!.........

      const driver = await Models.userModel.findOne({
        where: { id: driverId, role: 2 },
      });
      if (!driver) {
        return res.status(404).json({ message: "driver not found!" });
      }
      const nearestDriver = await Models.userModel.findOne({
        where: { id: driverId, role: 2 },
        order: literal(`
        6371 * acos(
      cos(radians(${userLatitude})) *
      cos(radians(latitude)) *
      cos(radians(longitude) - radians(${userLongitude})) +
      sin(radians(${userLatitude})) *
      sin(radians(latitude))
    )
  `),
        limit: 1,
      });
      const notify = await Models.notificationModel.create({
        receiverId: req.user.id,
        message: "SEARCHING YOUR DRIVER NEAR BY",
      });
      let price = 0;
      const lat1 = Number(pickUpLatitude);
      const lon1 = Number(pickUpLongitude);
      const lat2 = Number(dropLatitude);
      const lon2 = Number(dropLongitude);

      if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
        return res.status(400).json({
          message: "Invalid pickup or drop coordinates",
        });
      }

      const distance = calculateDistance(lat1, lon1, lat2, lon2);
      if (distance <= 3) price = 50;
      else if (distance <= 6) price = 80;
      else if (distance <= 10) price = 120;
      else price = 120 + (distance - 10) * 15;
      const user = await Models.BookingModel.create({
        pickUpLocation,
        pickUpLatitude,
        pickUpLongitude,
        dropLocation,
        dropLatitude,
        dropLongitude,
        select,
        passenger,
        driverId,
        price,
      });
      let formattedPhone = phoneNumber;
      if (countryCode && !phoneNumber.startsWith("+")) {
        formattedPhone = `${countryCode}${phoneNumber}`;
      }
      const otp = await otpManager.sendOTP(formattedPhone);
      console.log(otp);
      return res.status(200).json({
        message: "BOOKING CREATION!",
        user,
        nearestDriver,
        notify,
      });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  bookingList: async (req, res) => {
    try {
      const booking = await Models.BookingModel.findAll();
      return res.status(200).json({ message: "BOOKING LIST!", booking });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  bookingDetails: async (req, res) => {
    try {
      const { bookingId } = req.body;
      const booking = await Models.BookingModel.findOne({
        where: { id: bookingId },
      });
      if (!booking) {
        return res.status(404).json({ message: "BOOKING NOT FOUND" });
      }
      return res.status(200).json({ message: "BOOKING DETAILS:", booking });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  bookingAssign: async (req, res) => {
    try {
      const driverId = req.user.id;
      const { bookingId } = req.body;

      // Find the driver
      const driver = await Models.userModel.findOne({
        where: { id: driverId, role: 2 },
      });
      if (!driver) {
        return res.status(404).json({ message: "USER NOT FOUND!" });
      }
      if (driver.isOnline === 0) {
        return res.status(404).json({ message: "DRIVER IS OFFLINE" });
      }
      // Find the Booking
      const booking = await Models.BookingModel.findOne({
        where: { id: bookingId },
      });
      if (!booking)
        return res.status(404).json({ message: "Booing NOT FOUND!" });

      //  Assign driver
      await Models.userModel.update(
        { isOrderAssign: 1, status: 2 },
        { where: { id: driverId } }
      );

      // Notify driver
      const driverassign = await Models.notificationModel.create({
        receiverId: driverId,
        bookingId: booking.id,
        title: "YOU HAVE BEEN ASSIGNED TO PERSON",
        message: "DRIVER ARRIVING ON YOUR LOCATION.",
      });
      console.log(">>>", driverassign);

      // Notify driver assign
      const bookingOwner = await Models.notificationModel.create({
        senderId: driverId,
        receiverId: booking.driverId,
        orderId: booking.id,
        title: "YOUR BOOKING HAS BEEN ASSIGNED",
        message: "A driver is on the way .",
      });
      console.log(">>>>", bookingOwner);

      return res
        .status(200)
        .json({ message: "DRIVER ASSIGNED SUCCESSFULLY", driver });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
  review: async (req, res) => {
    try {
      const userId = req.user.id;
      const { bookingId, DriverId, message, rating } = req.body;
      const booking = await Models.reviewModel.create({
        userId,
        bookingId,
        DriverId,
        message,
        rating,
      });
      return res.status(200).json({ message: "REVIEW OF DRIVER", booking });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  countRating: async (req, res) => {
    try {
      const driverId = req.body.DriverId;
      const { reviewId } = req.body;
      const driver = await Models.userModel.findOne({
        where: { id: driverId, role: 2 },
      });
      if (!driver) {
        return res.status(404).json({ message: "DRIVER NOT FOUND!" });
      }
      const review = await Models.reviewModel.findAll({
        where: { id: reviewId },
      });
      console.log(review);
      if (review.length == 0) {
        return res.status(404).json({ message: "NOT REVIEW FOUND!" });
      }
      const totaRating = review.length;
      return res.status(200).json({ message: "RATING", totaRating });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  paymentCash: async (req, res) => {
    try {
      const userId = req.user.id;
      const { bookingId, currency, Amount } = req.body;
      const payment = await Models.transactionModel.create({
        userId,
        bookingId,
        currency,
        Amount,
        paymentStatus: 0, // pending
        paymentMethod: 0, // COD
      });
      const notification = await Models.notificationModel.create({
        receiverId: userId,
        title: "pay your amount after order delievered!",
        description: "PAYEMENT MADE COD",
      });
      const booking = await Models.BookingModel.findOne({ id: bookingId });
      if (!booking) {
        return res.status(404).json({ message: "BOOKING NOT FOUND!" });
      }
      await Models.BookingModel.update(
        { isBookingCompelete: 1 },
        { where: { id: bookingId } }
      );
      const update = await Models.BookingModel.findOne({
        where: { id: bookingId },
      });
      return res.status(200).json({
        message: "PAYMENT COD CREATED",
        payment,
        notification,
        update,
      });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  createstripe: async (req, res) => {
    try {
      let response = {
        SK: process.env.STRIPE_SK,
        PK: process.env.STRIPE_PK,
      };
      return res.status(200).json({ message: "STRIPE DATA", response });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  createCard: async (req, res) => {
    try {
      const response = await commonHelper.createcard(
        req.user.customerId,
        req.body.cardToken
      );
      if (!response) {
        return res.status(404).json({ message: "ERROR IN CREATION" });
      }
      return res.status(200).json({ message: "CREATE CARD", response });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR!" });
    }
  },
  getToken: async (req, res) => {
    try {
      const token = { id: "tok_visa" };
      console.log("TEST CARD", token.id);
      return res.status(200).json({ message: "TOKEN", token });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
  cardList: async (req, res) => {
    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: req.user.customerId,
        type: "card",
      });
      const customer = await stripe.customers.retrieve(req.user.customerId);
      const defaultpaymentMethodId =
        customer.invoice_settings.default_payment_method;
      console.log("defaultpayment", defaultpaymentMethodId);
      const cardsWithDefaultFlag = paymentMethods.data.map((card) => {
        const isDefault = card.id === defaultpaymentMethodId;
        console.log(`Card ID: ${card.id}, Is Default: ${isDefault}`);
        return {
          ...card,
          isDefault,
        };
      });
      return res
        .status(200)
        .json({ message: "CARD LIST:", cardsWithDefaultFlag });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  createPayment: async (req, res) => {
    try {
      const { amount, cardId, bookingId } = req.body;
      const response = await stripe.paymentIntents.create({
        amount: parseInt(amount * 100),
        currency: "usd",
        customer: req.user.customerId,
        payment_method: cardId,
        confirm: true,
        return_url: "http://localhost:3000/users/cmcUser",
      });
      const Booking = await Models.BookingModel.findOne({
        where: { id: bookingId },
      });
      if (!Booking) {
        return res.status(404).json({ message: "Booking NOT FOUND!" });
      }
      const update = await Models.BookingModel.update(
        { isBookingCompelete: 1 },
        { where: { id: bookingId } }
      );
      return res
        .status(200)
        .json({ message: "PAYMENT CREATE", response, update });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  stripeIntent: async (req, res) => {
    try {
      console.log(">>>", req.body);
      let userDetail = await Models.userModel.findOne({
        where: { id: req.user.id },
      });
      const stripeCustomerId = userDetail.customerId;
      const ephemeralKey = await stripe.ephemeralKeys.create(
        {
          customer: stripeCustomerId,
        },
        { apiVersion: "2023-10-16" }
      );
      const paymentIntent = await stripe.paymentIntents.create({
        amount: parseInt(req.body.amount) * 100,
        currency: "usd",
        customer: stripeCustomerId,
        automatic_payment_methods: {
          enabled: true,
        },
      });
      let result = {
        paymentIntent: paymentIntent.client_secret,

        ephemeralKey: ephemeralKey.secret,

        customer: userDetail.customerId,

        publishableKey: process.env.STRIPE_PK,

        transactionId: paymentIntent.id,
      };
      const { bookingId } = req.body;
      let bookingDetails = await Models.BookingModel.findOne(
        { id: bookingId },
        { where: { id: bookingId } }
      );
      let objectToSave = {
        userId: req.user.id,
        bookingId: bookingDetails,
        amount: req.body.amount,

        chargeAmount: req.body.chargeAmount,

        transactionId: paymentIntent.id,

        description: `You received ${parseInt(req.body.amount)} $`,
      };

      await Models.transactionModel.create(objectToSave);
      return res.status(200).json({ message: "DATA INTENT", result });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
};
