// Export a function that Express runs on every request
module.exports = (req, res, next) => {
  // Make any saved message available to templates as "flash", or null if there is none
  res.locals.flash = req.session.flash || null;
  // Delete the message so it is shown only once
  delete req.session.flash;
  // Continue to the next middleware or route
  next();
};