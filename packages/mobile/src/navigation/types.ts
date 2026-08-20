import type { NavigatorScreenParams } from '@react-navigation/native';

export type ClienteTabParamList = {
  Inicio: undefined;
  NuevoTurno: undefined;
  MisTurnos: undefined;
};

export type DuenoTabParamList = {
  Agenda: undefined;
  Servicios: undefined;
  Horarios: undefined;
  Bloqueos: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Registro: undefined;
  Cliente: NavigatorScreenParams<ClienteTabParamList>;
  Dueno: NavigatorScreenParams<DuenoTabParamList>;
};
