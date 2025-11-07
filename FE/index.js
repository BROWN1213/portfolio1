/**
 * @format
 */
import 'react-native-gesture-handler'; // 👈 제일 첫 줄에 추가 (중요!)

import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';

// react-native-screens 최적화 (권장)
import { enableScreens } from 'react-native-screens';
enableScreens(true);

AppRegistry.registerComponent(appName, () => App);
