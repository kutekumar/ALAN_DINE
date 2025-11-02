import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const useHaptics = () => {
  const triggerHaptic = async (type = 'impactLight') => {
    if (Platform.OS === 'ios') {
      try {
        switch (type) {
          case 'notificationSuccess':
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            break;
          case 'notificationWarning':
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            break;
          case 'notificationError':
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            break;
          case 'impactLight':
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            break;
          case 'impactMedium':
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            break;
          case 'impactHeavy':
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            break;
          case 'selection':
            await Haptics.selectionAsync();
            break;
          default:
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch (error) {
        console.log('Haptic feedback not available:', error);
      }
    }
  };

  const triggerSuccess = () => {
    triggerHaptic('notificationSuccess');
  };

  const triggerWarning = () => {
    triggerHaptic('notificationWarning');
  };

  const triggerError = () => {
    triggerHaptic('notificationError');
  };

  const triggerImpactLight = () => {
    triggerHaptic('impactLight');
  };

  const triggerImpactMedium = () => {
    triggerHaptic('impactMedium');
  };

  const triggerImpactHeavy = () => {
    triggerHaptic('impactHeavy');
  };

  const triggerSelection = () => {
    triggerHaptic('selection');
  };

  return {
    triggerSuccess,
    triggerWarning,
    triggerError,
    triggerImpactLight,
    triggerImpactMedium,
    triggerImpactHeavy,
    triggerSelection,
  };
};

export default useHaptics;