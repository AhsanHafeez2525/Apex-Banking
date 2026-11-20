import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Platform, KeyboardEvent } from 'react-native';
import { KeyboardController } from 'react-native-keyboard-controller';

export interface UseKeyboardOptions {
  onKeyboardShow?: (height: number) => void;
  onKeyboardHide?: () => void;
}

export interface UseKeyboardReturn {
  isKeyboardVisible: boolean;
  keyboardHeight: number;
  dismiss: () => void;
  dismissProps: {
    onPress: () => void;
    accessible: boolean;
  };
}

/**
 * Custom hook wrapping react-native-keyboard-controller & React Native Keyboard
 * 1) Dismisses keyboard when clicking anywhere outside
 * 2) Tracks keyboard visibility & height to prevent inputs from being obscured
 */
export function useKeyboard(options?: UseKeyboardOptions): UseKeyboardReturn {
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const dismiss = useCallback(() => {
    try {
      KeyboardController.dismiss();
    } catch {
      Keyboard.dismiss();
    }
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, (e: KeyboardEvent) => {
      const height = e.endCoordinates.height;
      setKeyboardVisible(true);
      setKeyboardHeight(height);
      options?.onKeyboardShow?.(height);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
      options?.onKeyboardHide?.();
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [options]);

  return {
    isKeyboardVisible,
    keyboardHeight,
    dismiss,
    dismissProps: {
      onPress: dismiss,
      accessible: false,
    },
  };
}
