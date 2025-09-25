const usersStorage = require("../storages/usersStorage");
const { body, validationResult } = require("express-validator");

const alphaErr = "must only contain letters.";
const lengthErr = "must be between 1 and 10 characters.";

const validateUser = [
  body("firstName")
    .trim()
    .isAlpha()
    .withMessage(`First name ${alphaErr}`)
    .isLength({ min: 1, max: 10 })
    .withMessage(`First name ${lengthErr}`),
  body("lastName")
    .trim()
    .isAlpha()
    .withMessage(`Last name ${alphaErr}`)
    .isLength({ min: 1, max: 10 })
    .withMessage(`Last name ${lengthErr}`),
  body("email")
    .trim() // Remove whitespace
    .toLowerCase() // Convert to lowercase
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .isLength({ min: 5, max: 254 })
    .withMessage("Email must be between 5 and 254 characters")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
      outlookdotcom_remove_subaddress: false,
      yahoo_remove_subaddress: false,
      icloud_remove_subaddress: false,
    }),
  body("age")
    .optional({ checkFalsy: true })
    .trim()
    .isNumeric()
    .withMessage("Age must be a number")
    .isInt({ min: 18, max: 120 })
    .withMessage("Age must be between 18 and 120")
    .toInt(),
  body("bio")
    .optional({ checkFalsy: true })
    .trim()
    .escape() // Escape HTML characters for security
    .isLength({ max: 200 })
    .withMessage("Bio must not exceed 200 characters"),
];

exports.usersListGet = (req, res) => {
  res.render("index", {
    title: "User list",
    users: usersStorage.getUsers(),
  });
};

exports.usersCreateGet = (req, res) => {
  res.render("createUser", {
    title: "Create user",
  });
};

// We can pass an entire array of middleware validations to our controller.
exports.usersCreatePost = [
  validateUser,
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render("createUser", {
        title: "Create user",
        errors: errors.array(),
      });
    }
    const { firstName, lastName, email, age, bio } = req.body;
    usersStorage.addUser({ firstName, lastName, email, age, bio });
    res.redirect("/");
  },
];

//UPDATE
exports.usersUpdateGet = (req, res) => {
  const user = usersStorage.getUser(req.params.id);
  res.render("updateUser", {
    title: "Update user",
    user: user,
  });
};

exports.usersUpdatePost = [
  validateUser,
  (req, res) => {
    const user = usersStorage.getUser(req.params.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render("updateUser", {
        title: "Update user",
        user: user,
        errors: errors.array(),
      });
    }
    const { firstName, lastName, email, age, bio } = req.body;
    usersStorage.updateUser(req.params.id, {
      firstName,
      lastName,
      email,
      age,
      bio,
    });
    res.redirect("/");
  },
];

// Tell the server to delete a matching user, if any. Otherwise, respond with an error.
exports.usersDeletePost = (req, res) => {
  usersStorage.deleteUser(req.params.id);
  res.redirect("/");
};

// SEARCH functionality
exports.usersSearchGet = (req, res) => {
  const { name, email } = req.query;
  let results = [];
  let searchPerformed = false;

  // Only perform search if at least one search parameter is provided
  if (name || email) {
    searchPerformed = true;
    const allUsers = usersStorage.getUsers();

    results = allUsers.filter((user) => {
      let matchesName = true;
      let matchesEmail = true;

      // Check name match (search in both firstName and lastName)
      if (name && name.trim() !== "") {
        const searchName = name.toLowerCase().trim();
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        const firstName = user.firstName.toLowerCase();
        const lastName = user.lastName.toLowerCase();

        matchesName =
          fullName.includes(searchName) ||
          firstName.includes(searchName) ||
          lastName.includes(searchName);
      }

      // Check email match
      if (email && email.trim() !== "") {
        const searchEmail = email.toLowerCase().trim();
        matchesEmail = user.email.toLowerCase().includes(searchEmail);
      }

      // Return true if both conditions match (when both are searched)
      // or if only the searched field matches
      return matchesName && matchesEmail;
    });
  }

  res.render("search", {
    title: "Search Users",
    results: results,
    searchPerformed: searchPerformed,
    searchQuery: { name: name || "", email: email || "" },
  });
};
