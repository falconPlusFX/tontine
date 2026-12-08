import React from 'react';
import { Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { AppIcon } from './AppIcon';
import { Screen } from './UI';
import { colors, webFontFamily } from '../theme';

const webFont = Platform.OS === 'web' ? webFontFamily : undefined;

export function AuthLayout({ children, showBanner = true }: { children: React.ReactNode; showBanner?: boolean }) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: wide ? 28 : 14 }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            width: '100%',
            maxWidth: showBanner ? 1050 : 560,
            alignSelf: 'center',
            flexDirection: showBanner && wide ? 'row' : 'column',
            overflow: 'hidden',
            borderRadius: 28,
            backgroundColor: colors.surface,
            shadowColor: colors.primaryDark,
            shadowOffset: { width: 0, height: 14 },
            shadowOpacity: 0.12,
            shadowRadius: 28,
            elevation: 5,
          }}
        >
          {showBanner ? (
            <View
              style={{
                flex: 1,
                minHeight: wide ? 580 : 215,
                padding: wide ? 42 : 25,
                justifyContent: 'space-between',
                backgroundColor: colors.primaryDark,
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  width: 260,
                  height: 260,
                  borderRadius: 130,
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  right: -100,
                  bottom: -100,
                }}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primary,
                  }}
                >
                  <AppIcon name="savings" size={23} color="#fff" />
                </View>
                <Text style={{ color: '#fff', fontFamily: webFont, fontSize: 20, fontWeight: '800' }}>Tontine</Text>
              </View>

              <View style={{ marginTop: wide ? 60 : 32, marginBottom: 28 }}>
                <Text style={{ color: '#B9E6D3', fontFamily: webFont, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>
                  L’ÉPARGNE, ENSEMBLE
                </Text>
                <Text
                  style={{
                    color: '#fff',
                    fontFamily: webFont,
                    fontSize: wide ? 38 : 28,
                    fontWeight: '800',
                    lineHeight: wide ? 46 : 35,
                    marginTop: 13,
                  }}
                >
                  Des projets qui avancent grâce au collectif.
                </Text>
                <Text style={{ color: '#D5E9E0', fontFamily: webFont, fontSize: 14, lineHeight: 22, marginTop: 13 }}>
                  Gérez vos groupes, suivez les cotisations et gardez une vue claire sur chaque tontine.
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppIcon name="check" size={18} color="#B9E6D3" />
                <Text style={{ color: '#D5E9E0', fontFamily: webFont, fontSize: 12, fontWeight: '600' }}>
                  Simple · Clair · Collectif
                </Text>
              </View>
            </View>
          ) : null}

          <View
            style={{
              flex: showBanner ? 1 : undefined,
              justifyContent: 'center',
              padding: wide && showBanner ? 52 : wide ? 40 : 24,
              backgroundColor: colors.surface,
            }}
          >
            {children}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
