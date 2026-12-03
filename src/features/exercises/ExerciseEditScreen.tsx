import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../core/di/AppContext';
import { MAX_VARIANTS_PER_EXERCISE } from '../../core/domain/variantService';
import { Variant } from '../../core/models/entities';
import { RootStackParamList } from '../../navigation/types';
import { SectionLabel } from '../../shared/components/SectionLabel';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { AddVariantModal } from '../variants/AddVariantModal';

type Props = NativeStackScreenProps<RootStackParamList, 'ExerciseEdit'>;

export function ExerciseEditScreen({ route, navigation }: Props) {
  const { dayId, exerciseId } = route.params;
  const { container, colors } = useApp();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [targetSets, setTargetSets] = useState('3');
  const [targetRepsMin, setTargetRepsMin] = useState('8');
  const [targetRepsMax, setTargetRepsMax] = useState('10');
  const [notes, setNotes] = useState('');
  const [variants, setVariants] = useState<Variant[]>([]);
  const [saving, setSaving] = useState(false);
  const [addVariantVisible, setAddVariantVisible] = useState(false);

  const isEditing = Boolean(exerciseId);
  const inputColors = {
    color: colors.textPrimary,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  };

  // handleSave viene definita più sotto: il ref evita closure obsolete nell'header
  const handleSaveRef = useRef<() => void>(() => {});

  useEffect(() => {
    navigation.setOptions({
      title: isEditing
        ? strings.exercises.editScreenTitle
        : strings.exercises.newScreenTitle,
      headerRight: () => (
        <Pressable
          onPress={() => handleSaveRef.current()}
          disabled={saving}
          style={[styles.headerSave, { opacity: saving ? 0.6 : 1 }]}
          hitSlop={8}
        >
          <Text style={[typography.bodyStrong, { color: colors.accent }]}>
            {strings.common.save}
          </Text>
        </Pressable>
      ),
    });
  }, [navigation, isEditing, saving, colors]);

  useEffect(() => {
    if (!exerciseId) return;
    let active = true;
    (async () => {
      const ex = await container.exerciseService.getExercise(exerciseId);
      const vars = await container.variantService.listVariants(exerciseId);
      if (active && ex) {
        setName(ex.name);
        setTargetSets(String(ex.targetSets));
        setTargetRepsMin(String(ex.targetRepsMin));
        setTargetRepsMax(String(ex.targetRepsMax));
        setNotes(ex.notes);
        setVariants(vars);
      }
    })();
    return () => {
      active = false;
    };
  }, [container, exerciseId]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(strings.common.error, "Inserisci il nome dell'esercizio.");
      return;
    }
    const setsNum = parseInt(targetSets, 10) || 3;
    const minNum = parseInt(targetRepsMin, 10) || 8;
    const maxNum = parseInt(targetRepsMax, 10) || minNum;

    setSaving(true);
    try {
      if (exerciseId) {
        await container.exerciseService.updateExercise(exerciseId, {
          name: name.trim(),
          targetSets: setsNum,
          targetRepsMin: minNum,
          targetRepsMax: maxNum,
          notes: notes.trim(),
        });
        for (const v of variants) {
          await container.variantService.updateVariant(v.id, {
            name: v.name,
            notes: v.notes,
          });
        }
      } else {
        await container.exerciseService.createExercise({
          dayId,
          name: name.trim(),
          targetSets: setsNum,
          targetRepsMin: minNum,
          targetRepsMax: maxNum,
          notes: notes.trim(),
        });
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        strings.common.error,
        err instanceof Error ? err.message : 'Errore nel salvataggio'
      );
    } finally {
      setSaving(false);
    }
  };

  handleSaveRef.current = handleSave;

  const handleDeleteExercise = () => {
    if (!exerciseId) return;
    Alert.alert(
      strings.exercises.deleteExerciseTitle,
      strings.exercises.deleteExerciseMessage,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.common.delete,
          style: 'destructive',
          onPress: async () => {
            await container.exerciseService.deleteExercise(exerciseId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleDeleteVariant = (variantId: string) => {
    Alert.alert(
      strings.exercises.deleteVariantTitle,
      strings.exercises.deleteVariantMessage,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.common.delete,
          style: 'destructive',
          onPress: async () => {
            await container.variantService.deleteVariant(variantId);
            if (exerciseId) {
              const updated =
                await container.variantService.listVariants(exerciseId);
              setVariants(updated);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.lg },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[typography.small, { color: colors.textMuted }]}>
        {strings.exercises.nameLabel}
      </Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={strings.exercises.namePlaceholder}
        placeholderTextColor={colors.textMuted}
        style={[
          typography.body,
          styles.input,
          inputColors,
        ]}
      />

      <View style={styles.targetRow}>
        <View style={styles.targetCol}>
          <Text style={[typography.small, { color: colors.textMuted }]}>
            {strings.exercises.setsLabel}
          </Text>
          <TextInput
            value={targetSets}
            onChangeText={setTargetSets}
            keyboardType="number-pad"
            style={[
              typography.body,
              styles.input,
              inputColors,
            ]}
          />
        </View>
        <View style={styles.targetCol}>
          <Text style={[typography.small, { color: colors.textMuted }]}>
            {strings.exercises.repsMinLabel}
          </Text>
          <TextInput
            value={targetRepsMin}
            onChangeText={setTargetRepsMin}
            keyboardType="number-pad"
            style={[
              typography.body,
              styles.input,
              inputColors,
            ]}
          />
        </View>
        <View style={styles.targetCol}>
          <Text style={[typography.small, { color: colors.textMuted }]}>
            {strings.exercises.repsMaxLabel}
          </Text>
          <TextInput
            value={targetRepsMax}
            onChangeText={setTargetRepsMax}
            keyboardType="number-pad"
            style={[
              typography.body,
              styles.input,
              inputColors,
            ]}
          />
        </View>
      </View>

      <Text style={[typography.small, { color: colors.textMuted }]}>
        {strings.exercises.notesLabel}
      </Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder={strings.exercises.notesPlaceholder}
        placeholderTextColor={colors.textMuted}
        multiline
        style={[
          typography.body,
          styles.input,
          styles.notesInput,
          inputColors,
        ]}
      />

      {isEditing && exerciseId && (
        <View style={styles.variantsSection}>
          <SectionLabel style={{ marginTop: spacing.md }}>
            {strings.exercises.variantsSectionTitle}
          </SectionLabel>

          {variants.map((v) => (
            <View
              key={v.id}
              style={[
                styles.variantCard,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <View style={styles.variantHeader}>
                <Text style={[typography.small, { color: colors.accent }]}>
                  {strings.exercises.variantLabel(v.slot)}
                </Text>
                <Pressable
                  onPress={() => handleDeleteVariant(v.id)}
                  hitSlop={8}
                >
                  <Text style={[typography.small, { color: colors.danger }]}>
                    {strings.common.delete}
                  </Text>
                </Pressable>
              </View>
              <TextInput
                value={v.name}
                onChangeText={(text) =>
                  setVariants((prev) =>
                    prev.map((item) =>
                      item.id === v.id ? { ...item, name: text } : item
                    )
                  )
                }
                placeholder={strings.exercises.variantNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  typography.body,
                  styles.input,
                  inputColors,
                ]}
              />
              <TextInput
                value={v.notes}
                onChangeText={(text) =>
                  setVariants((prev) =>
                    prev.map((item) =>
                      item.id === v.id ? { ...item, notes: text } : item
                    )
                  )
                }
                placeholder={strings.exercises.variantNotesPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  typography.small,
                  styles.input,
                  inputColors,
                ]}
              />
            </View>
          ))}

          {variants.length < MAX_VARIANTS_PER_EXERCISE && (
            <Pressable
              onPress={() => setAddVariantVisible(true)}
              style={[styles.addVariantBtn, { borderColor: colors.border }]}
            >
              <Text style={[typography.body, { color: colors.accent }]}>
                {strings.exercises.addVariantButton}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {isEditing && (
        <Pressable
          onPress={handleDeleteExercise}
          style={[styles.deleteBtn, { borderColor: colors.border }]}
        >
          <Text style={[typography.body, { color: colors.danger }]}>
            {strings.exercises.deleteExerciseTitle}
          </Text>
        </Pressable>
      )}

      <AddVariantModal
        visible={addVariantVisible}
        onClose={() => setAddVariantVisible(false)}
        onSave={async (vName, vNotes) => {
          if (!exerciseId) return;
          await container.variantService.addVariant({
            exerciseId,
            name: vName,
            notes: vNotes,
          });
          const updated =
            await container.variantService.listVariants(exerciseId);
          setVariants(updated);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  targetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  targetCol: {
    flex: 1,
    gap: spacing.xs,
  },
  variantsSection: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  variantCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.row,
    padding: spacing.md,
    gap: spacing.xs,
  },
  variantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  addVariantBtn: {
    minHeight: spacing.minTouchTarget,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.row,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSave: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingLeft: spacing.md,
  },
  deleteBtn: {
    minHeight: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.row,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
});
