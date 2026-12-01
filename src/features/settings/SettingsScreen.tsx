import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../core/di/AppContext';
import { importSeedProgram } from '../../core/db/seed';
import { ThemePreference } from '../../core/models/entities';
import { RootStackParamList } from '../../navigation/types';
import { Divider } from '../../shared/components/Divider';
import { strings } from '../../shared/strings/it';
import { spacing, typography } from '../../shared/theme/tokens';
import { getLocalIsoDate } from '../../shared/utils/date';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export function SettingsScreen({ navigation }: Props) {
  const { container, colors, themePreference, setThemePreference } = useApp();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: strings.settings.screenTitle,
    });
  }, [navigation]);

  const handleExport = async () => {
    setBusy(true);
    try {
      const json = await container.backupService.exportBackup();
      const filename = `scheda-palestra-${getLocalIsoDate()}.json`;
      const file = new File(Paths.cache, filename);
      file.write(json);

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert(strings.common.error, strings.settings.exportError);
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: strings.settings.exportJson,
      });
    } catch (err) {
      Alert.alert(
        strings.common.error,
        err instanceof Error ? err.message : strings.settings.exportError
      );
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      const asset = result.assets[0];
      const file = new File(asset.uri);
      const text = await file.text();

      Alert.alert(
        strings.settings.importConfirmTitle,
        strings.settings.importConfirmMessage,
        [
          { text: strings.common.cancel, style: 'cancel' },
          {
            text: strings.common.confirm,
            style: 'destructive',
            onPress: async () => {
              setBusy(true);
              try {
                await container.backupService.importBackup(text);
                Alert.alert(
                  strings.settings.screenTitle,
                  strings.settings.importSuccess
                );
                navigation.popToTop();
              } catch (err) {
                Alert.alert(
                  strings.common.error,
                  err instanceof Error
                    ? err.message
                    : strings.settings.importError
                );
              } finally {
                setBusy(false);
              }
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert(
        strings.common.error,
        err instanceof Error ? err.message : strings.settings.importError
      );
    }
  };

  const handleImportSeed = () => {
    Alert.alert(
      strings.settings.seedConfirmTitle,
      strings.settings.seedConfirmMessage,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.common.confirm,
          onPress: async () => {
            setBusy(true);
            try {
              await importSeedProgram({
                dayService: container.dayService,
                exerciseService: container.exerciseService,
                logService: container.logService,
                metaRepo: container.metaRepo,
              });
              Alert.alert(
                strings.settings.screenTitle,
                strings.settings.seedSuccess
              );
              navigation.popToTop();
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: strings.settings.themeSystem },
    { value: 'light', label: strings.settings.themeLight },
    { value: 'dark', label: strings.settings.themeDark },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
    >
      <View style={styles.section}>
        <Text style={[typography.small, { color: colors.textMuted }]}>
          {strings.settings.unitSection}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textPrimary, marginTop: spacing.xs },
          ]}
        >
          {strings.settings.unitValue}
        </Text>
      </View>

      <Divider />

      <View style={styles.section}>
        <Text style={[typography.small, { color: colors.textMuted }]}>
          {strings.settings.themeSection}
        </Text>
        <View style={styles.themeRow}>
          {themeOptions.map((opt) => {
            const active = themePreference === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setThemePreference(opt.value)}
                style={[
                  styles.themeChip,
                  {
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active
                      ? colors.highlightBg
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: active ? colors.accent : colors.textPrimary },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Divider />

      <View style={styles.section}>
        <Text
          style={[
            typography.small,
            { color: colors.textMuted, marginBottom: spacing.xs },
          ]}
        >
          {strings.settings.backupSection}
        </Text>

        <Pressable
          onPress={handleExport}
          disabled={busy}
          style={styles.actionRow}
        >
          <Text style={[typography.body, { color: colors.accent }]}>
            {strings.settings.exportJson}
          </Text>
        </Pressable>

        <Divider />

        <Pressable
          onPress={handleImport}
          disabled={busy}
          style={styles.actionRow}
        >
          <Text style={[typography.body, { color: colors.accent }]}>
            {strings.settings.importJson}
          </Text>
        </Pressable>

        <Divider />

        <Pressable
          onPress={handleImportSeed}
          disabled={busy}
          style={styles.actionRow}
        >
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {strings.settings.importSeed}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  themeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  themeChip: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionRow: {
    minHeight: spacing.minTouchTarget + 4,
    justifyContent: 'center',
  },
});
