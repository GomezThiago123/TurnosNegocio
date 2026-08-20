import { registerRootComponent } from 'expo';
import App from './App';

// registerRootComponent, en vez de un ReactDOM.createRoot como en desktop,
// es lo que engancha el componente raíz con el runtime nativo de
// Expo/React Native (y además configura correctamente el entry point tanto
// para Expo Go como para un build standalone).
registerRootComponent(App);
