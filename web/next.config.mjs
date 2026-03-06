/** @type {import('next').NextConfig} */
const nextConfig = {
  // Exclude native node modules from webpack bundling
  webpack: (config, { isServer }) => {
    // Ignore native bindings that can't be bundled
    config.externals = config.externals || [];
    config.externals.push({
      'onnxruntime-node': 'commonjs onnxruntime-node',
    });

    // Handle .node files
    config.module.rules.push({
      test: /\.node$/,
      loader: 'ignore-loader',
    });

    // Handle face-api.js node dependencies on client side
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        encoding: false,
        'node-fetch': false,
      };
    }

    return config;
  },

  // Transpile packages that need it
  transpilePackages: ['three'],
};

export default nextConfig;
