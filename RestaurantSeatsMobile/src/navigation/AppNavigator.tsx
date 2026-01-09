import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/HomeScreen';
import { ClientScreen } from '../screens/ClientScreen';
import { OperatorScreen } from '../screens/OperatorScreen';

export type RootStackParamList = {
  Home: undefined;
  Client: undefined;
  Operator: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Client" component={ClientScreen} />
        <Stack.Screen name="Operator" component={OperatorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};


