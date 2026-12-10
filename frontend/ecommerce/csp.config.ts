module.exports = {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://trusted.cdn.com', 'https://js.stripe.com'],
      // Stripe Payment Element chạy trong iframe của Stripe.
      frameSrc: ['https://js.stripe.com', 'https://hooks.stripe.com'],
      imgSrc: ["'self'", 'data:', 'https://images.example.com'],
    },
  };
  