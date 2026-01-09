import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.title}>Restaurant Seats — MVP</Text>
        <Text style={styles.subtitle}>
          Выберите режим: клиент (карта) или организация (панель оператора).
        </Text>
        <View style={styles.buttonContainer}>
          <Button
            title="Я клиент"
            onPress={() => navigation.navigate('Client')}
            style={styles.button}
          />
          <Button
            title="Я организация (оператор)"
            onPress={() => navigation.navigate('Operator')}
            variant="secondary"
            style={styles.button}
          />
        </View>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  card: {
    maxWidth: 980,
    alignSelf: 'center',
    width: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 24,
  },
  buttonContainer: {
    gap: 12,
  },
  button: {
    width: '100%',
  },
});


