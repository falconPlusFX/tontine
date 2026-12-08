import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, TextInput, TextInputProps, TextProps, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors, spacing, webFontFamily } from '../theme';

const webFont = Platform.OS === 'web' ? webFontFamily : undefined;
type FeedbackTone = 'success' | 'error';
type ToastMessage = { id: number; message: string; tone: FeedbackTone; duration: number };
type FeedbackContextValue = { show: (message: string, tone: FeedbackTone) => void };
const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function Toast({ toast, onDismiss }: { toast: ToastMessage; onDismiss: () => void }) {
  const accent = toast.tone === 'error' ? colors.danger : colors.success;
  const progress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    progress.setValue(1);
    const animation = Animated.timing(progress, {
      toValue: 0,
      duration: toast.duration,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, toast.duration, toast.id]);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: 72,
        left: 0,
        right: 0,
        zIndex: 1000,
        elevation: 20,
        alignItems: 'center',
        paddingHorizontal: 16,
      }}
    >
      <View
        key={toast.id}
        accessibilityRole={toast.tone === 'error' ? 'alert' : 'status'}
        style={{
          width: '100%',
          maxWidth: 560,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          borderLeftWidth: 5,
          borderLeftColor: accent,
          paddingVertical: 14,
          paddingLeft: 16,
          paddingRight: 10,
          paddingBottom: 18,
          overflow: 'hidden',
          shadowColor: '#10251C',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.16,
          shadowRadius: 20,
          elevation: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: webFont, fontSize: 11, fontWeight: '800', color: accent, marginBottom: 3 }}>
            {toast.tone === 'error' ? 'Une erreur est survenue' : 'Opération réussie'}
          </Text>
          <Text style={{ fontFamily: webFont, color: colors.text, fontSize: 14, lineHeight: 20 }}>
            {toast.message}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le message"
          onPress={onDismiss}
          hitSlop={8}
          style={{ padding: 8, marginLeft: 6 }}
        >
          <Text style={{ fontFamily: webFont, fontSize: 20, lineHeight: 22, color: colors.muted }}>×</Text>
        </Pressable>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 4,
            backgroundColor: toast.tone === 'error' ? '#FCEAEA' : '#E6F4ED',
          }}
        >
          <Animated.View
            style={{
              width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              height: '100%',
              backgroundColor: accent,
            }}
          />
        </View>
      </View>
    </View>
  );
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const show = useCallback((message: string, tone: FeedbackTone) => {
    if (timer.current) clearTimeout(timer.current);
    const duration = tone === 'error' ? 7000 : 4500;
    setToast({ id: ++nextId.current, message, tone, duration });
    timer.current = setTimeout(dismiss, duration);
  }, [dismiss]);
  const contextValue = useMemo(() => ({ show }), [show]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <FeedbackContext.Provider value={contextValue}>
      <View style={{ flex: 1 }}>
        {children}
        {toast ? <Toast toast={toast} onDismiss={dismiss} /> : null}
      </View>
    </FeedbackContext.Provider>
  );
}

export function AppText({ style, ...props }: TextProps) {
  return <Text {...props} style={[{ fontFamily: webFont }, style]} />;
}

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ flex: 1, backgroundColor: colors.background, padding: spacing.md }, style]}>
      {children}
    </View>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontFamily: webFont, fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 6 }}>{children}</Text>;
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontFamily: webFont, color: colors.muted, fontSize: 13, lineHeight: 19 }}>{children}</Text>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 20,
          padding: 18,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: colors.border,
          shadowColor: colors.primaryDark,
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: 0.06,
          shadowRadius: 14,
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: secondary ? colors.paleGreen : colors.primary,
        padding: 15,
        borderRadius: 14,
        alignItems: 'center',
        marginTop: 10,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <Text style={{ fontFamily: webFont, color: secondary ? colors.primary : '#fff', fontWeight: '700' }}>{title}</Text>
    </TouchableOpacity>
  );
}

export function FeedbackMessage({ message, tone }: { message: string; tone: 'success' | 'error' }) {
  const feedback = useContext(FeedbackContext);

  useEffect(() => {
    feedback?.show(message, tone);
  }, [feedback, message, tone]);

  if (feedback) return null;

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={{
        marginTop: 12,
        padding: 14,
        borderRadius: 14,
        backgroundColor: tone === 'success' ? '#E6F4ED' : '#FCEAEA',
        borderWidth: 1,
        borderColor: tone === 'success' ? '#C8E6D6' : '#F2CCCC',
      }}
    >
      <Text style={{ fontFamily: webFont, color: tone === 'success' ? colors.success : colors.danger, lineHeight: 20 }}>
        {message}
      </Text>
    </View>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: 15 }}>
      <Text       style={{ fontFamily: webFont, fontWeight: '700', color: colors.text, marginBottom: 7, fontSize: 13 }}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[
          {
            backgroundColor: '#fff',
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 13,
            padding: 14,
            fontSize: 15,
            color: colors.text,
            fontFamily: webFont,
          },
          props.style,
        ]}
      />
    </View>
  );
}

export function Pill({ label, tone = 'green' }: { label: string; tone?: 'green' | 'yellow' | 'red' | 'gray' }) {
  const map = {
    green: ['#E6F4ED', '#18734E'],
    yellow: ['#FFF4DB', '#986A12'],
    red: ['#FCEAEA', '#B43C3C'],
    gray: ['#EEF1EF', '#65716B'],
  } as const;
  const [backgroundColor, color] = map[tone];

  return (
    <View style={{ backgroundColor, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: webFont, fontSize: 11, fontWeight: '700', color }}>{label}</Text>
    </View>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 14,
        marginBottom: 12,
      }}
    >
      <Text style={{ fontFamily: webFont, fontSize: 18, fontWeight: '800', color: colors.text }}>{title}</Text>
      {action ? (
        <Text onPress={onAction} style={{ fontFamily: webFont, color: colors.primary, fontWeight: '700' }}>
          {action}
        </Text>
      ) : null}
    </View>
  );
}
