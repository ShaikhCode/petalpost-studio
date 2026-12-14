const config = {
  devIndicators: false,
  async redirects() {
    return [{ source: "/index.html", destination: "/", permanent: false }];
  },
};

export default config;
