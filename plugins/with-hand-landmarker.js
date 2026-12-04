const withHandLandmarker = require('expo-vision-camera-v4-mediapipe/plugin');

module.exports = function withTouchlessHandLandmarker(config, options) {
  return withHandLandmarker(config, options);
};
