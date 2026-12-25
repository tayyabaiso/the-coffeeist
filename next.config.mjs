export default {
  devIndicators: false,
  logging: {
    incomingRequests: {
      ignore: [/^\/api(\?|$)/],
    },
  },
  async redirects() {
    return ["index", "checkout"].map((name) => ({
      source: "/" + name + ".html",
      destination: name === "index" ? "/" : "/checkout",
      permanent: true,
    }));
  },
};
