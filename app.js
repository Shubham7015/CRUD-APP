const express = require("express");
const app = express();
const usermodel = require("./models/user");
const postmodel = require("./models/post");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");
const multerconfig= require("./config/multerconfig");
const crypto = require('crypto') ;

// Set the view engine to EJS for rendering templates
app.set("view engine", "ejs");

// Middleware to parse URL-encoded bodies and JSON data
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Middleware to parse cookies from the request headers
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// Route to render the home page
app.get("/", (req, res) => {
  res.render("index");
});

app.get('/profile/upload',(req,res)=>{
  res.render('profileupload') ;
})

app.post('/profile/upload',isLoggedIn,multerconfig.single('profilepic'),async(req,res)=>{
  let user = await usermodel.findOne({ email: req.user.email }) ;
  user.profilepic = req.file.filename ;
  await user.save();
  res.redirect('/profile');
})

// Route to render the login page
app.get("/login", (req, res) => {
  res.render("login");
});

// Route to handle user registration
app.post("/register", async (req, res) => {
  const { name, username, email, age, password } = req.body;

  // Check if a user with the given email already exists
  let user = await usermodel.findOne({ email });
  if (user) {
    return res.status(400).send("user already exists");
  }

  // Generate salt and hash the password before saving to the database
  bcrypt.genSalt(10, (err, salt) => {
    bcrypt.hash(password, salt, async (err, hash) => {
      // Create a new user record
      let user = await usermodel.create({
        name,
        username,
        email,
        age,
        password: hash,
      });

      // Generate a JWT token and set it in a cookie
      let token = jwt.sign({ email, userid: user._id }, "secretkey");
      res.cookie("token", token);
      res.send("registered successfully");
    });
  });
});

// Route to handle user logout by clearing the authentication cookie
app.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/login");
});

// Protected route that requires the user to be logged in
app.get("/profile", isLoggedIn, async (req, res) => {
  let user = await usermodel.findOne({ email: req.user.email }).populate("posts");
  res.render("profile", { user });
});

app.get("/like/:id", isLoggedIn, async (req, res) => {
  let post = await postmodel.findOne({ _id: req.params.id }).populate("user");
  if (!post.likes.includes(req.user.userid)) {
    post.likes.push(req.user.userid);
  } else {
    post.likes.pull(req.user.userid);
  }
  await post.save();
  res.redirect("/profile");
});

app.get('/edit/:id', isLoggedIn ,async(req,res)=>{
  let post = await postmodel.findOne({_id:req.params.id}) ;
  res.render('edit' , {post})
})

app.post('/update/:id',isLoggedIn ,async(req,res)=>{
  await postmodel.findOneAndUpdate({_id:req.params.id},{content:req.body.content});
  res.redirect("/profile") ;
})


app.post('/post', isLoggedIn,async (req,res)=>{
    let user = await usermodel.findOne({ email: req.user.email }) ;
    let post = await postmodel.create({
        content: req.body.content,
        user: user._id,
    })
    user.posts.push(post._id);
    await user.save();
    res.redirect('/profile');
})

// Route to handle user login authentication
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  // Find user by email
  let user = await usermodel.findOne({ email });
  if (!user) {      
    return res.status(400).render("index");
  }

  // Compare provided password with the stored hashed password
  bcrypt.compare(password, user.password, (err, result) => {
    if (result) {
      // If password matches, generate a JWT token and set it in a cookie
      let token = jwt.sign({ email, userid: user._id }, "secretkey");
      res.cookie("token", token);
      res.render("profile", { user });
    } else {
      res.send("email or password is wrong");
    }
  });
});

// Middleware function to check if the user is authenticated via JWT
function isLoggedIn(req, res, next) {
  const token = req.cookies.token;
  if (token) {
    // Verify the JWT token
    jwt.verify(token, "secretkey", (err, decoded) => {
      if (err) {
        res.send("invalid token");
      } else {
        // Store decoded user info in request object for use in subsequent routes
        req.user = decoded;
        next();
      }
    });
  } else {
    res.redirect("/login");
  }
}

// Start the server on port 3000
app.listen(3000, () => {
  console.log("server is running on port 3000");
});
