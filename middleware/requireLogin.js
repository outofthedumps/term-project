// Export a function that Express runs before a protected page
module.exports = (req, res, next) => {
  // Let the request through if the user middleware found a logged-in customer
  if (res.locals.currentUser) return next();
  // Otherwise send the visitor to the login page
  res.redirect("/login");
};