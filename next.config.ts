import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [{ source: "/", destination: "/nl", permanent: false }];
  },
};

export default config;
