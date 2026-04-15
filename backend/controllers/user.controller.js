const userSchema = require("../models/user.model");

async function register(req, res) {
  try {
    const { name } = req.body;

    const isUserExist = await userSchema.findOne({ name });
    if (isUserExist) {
      return res.json({
        status: false,
        message: "User Already Exists. Please Login",
      });
    }

    const newUser = new userSchema({ name: name });
    await newUser.save();

    return res.json({ status: true, message: "User Registered Successfully", data: newUser });
  } catch (error) {
    console.log("error in register", error);
  }
}

async function login(req, res) {
  try {
    const { name } = req.body;

    const isUserExist = await userSchema.findOne({ name });
    if (!isUserExist) {
      return res.json({
        status: false,
        message: "No User Exists. Please Register",
      });
    }

    return res.json({ status: true, message: "User Logged Successfully", data: isUserExist });
  } catch (error) {
    console.log("error in register", error);
  }
}

module.exports = { register, login };
