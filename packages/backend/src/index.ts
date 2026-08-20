import { crearApp } from './app';
import { env } from './env';

const app = crearApp();

app.listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT}`);
});
