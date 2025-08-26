import express from "express";
import path from "path";
import mongoose, { mongo, Mongoose } from "mongoose";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { type } from "os";

mongoose
  .connect("mongodb://localhost:27017", {
    dbName: "backend",
  })
  .then(() => {
    console.log("connected to db");
  })
  .catch((e) => {
    console.log("error connecting to db: ", e);
  });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
  },
  email: {
    type: String,
  },
  password: {
    type: String
  }
});

const User = mongoose.model("User", userSchema);

const app = express();

//middlewares
app.use(express.static(path.join(path.resolve(), "public")));
app.use(express.urlencoded({ extended: true })); //for accessing body of form data
app.use(cookieParser());

//custom authentication middleware
const isAuthenticated = async (req, res, next) => {
  const { token } = req.cookies;
  if (token) {
    const decoded = jwt.verify(token, "asdfghjkl");

    req.user = await User.findById(decoded._id);

    next();
  } else {
    return res.redirect("/login");
  }
};

//setting up view engine
app.set("view engine", "ejs");

app.get("/", isAuthenticated, (req, res) => {
  res.render("logout", { name: req.user.name });
});

app.get("/register", (req, res) => {
  res.render("register");
});

app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  let user = await User.findOne({email}); 
  if(user){
    return res.redirect("/login");
  } 

  const hashedPassword = await bcrypt.hash(password, 10);

  user = await User.create({
    name,
    email,
    password: hashedPassword
  });

  const token = jwt.sign({ _id: user._id }, "asdfghjkl");

  res.cookie("token", token, {
    httpOnly: true,
    maxAge: new Date(Date.now() + 60 * 1000),
  });
  res.redirect("/");
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  let user = await User.findOne({email});
  if(!user){
    return res.redirect("/register");
  } 

  const isMatch = await bcrypt.compare(password, user.password)
  if(!isMatch){
    return res.render("login", {email, message: "Incorrect password"});
  }

  const token = jwt.sign({ _id: user._id }, "asdfghjkl");

  res.cookie("token", token, {
    httpOnly: true,
    maxAge: new Date(Date.now() + 60 * 1000),
  });
  res.redirect("/");
});

app.get("/logout", (req, res) => {
  res.cookie("token", null, {
    httpOnly: true,
    expires: new Date(Date.now()),
  });
  res.redirect("/");
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
