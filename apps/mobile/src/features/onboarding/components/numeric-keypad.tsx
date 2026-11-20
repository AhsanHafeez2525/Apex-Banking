import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Delete } from 'lucide-react-native';

interface NumericKeypadProps {
  onKeyPress: (key: string) => void;
  onBackspace: () => void;
}

export function NumericKeypad({ onKeyPress, onBackspace }: NumericKeypadProps) {
  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['+', '0', 'delete'],
  ];

  const handlePress = (key: string) => {
    if (key === 'delete') {
      onBackspace();
    } else {
      onKeyPress(key);
    }
  };

  return (
    <View style={styles.container}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((item) => (
            <Pressable
              key={item}
              onPress={() => handlePress(item)}
              style={({ pressed }) => [
                styles.key,
                pressed && styles.keyPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={item === 'delete' ? 'Backspace' : item}
            >
              {item === 'delete' ? (
                <Delete size={20} color="#94A3B8" />
              ) : item === '+' ? (
                <Text style={styles.specialKeyText}>+</Text>
              ) : (
                <Text style={styles.digitText}>{item}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginTop: 10,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    height: 48,
    backgroundColor: 'rgba(20, 32, 54, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: 'rgba(32, 52, 85, 0.95)',
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  digitText: {
    fontSize: 21,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  specialKeyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
