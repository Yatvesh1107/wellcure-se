const allowedOrigins = [
  "http://localhost:5173",
  "https://cockroachjantapartyofficial.co.in",
];

const domainRestriction = (req, res, next) => {
  const origin = req.headers.origin || req.headers.referer || "";

  const isAllowed = allowedOrigins.some((allowed) => origin.startsWith(allowed));

  if (!isAllowed) {
    return res.status(403).json({
      success: false,
      message: "Access denied: video streaming is restricted to authorized domains only.",
    });
  }

  next();
};

module.exports = domainRestriction;
