import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApp, type FeedItem } from '../features/app/AppProvider';
import { getLocalizedSourceRef, getLocalizedWorkTitle } from '../i18n/strings';
import { getLiquidGlassButtonStyle, LIQUID_RADIUS, MIN_TOUCH_SIZE } from './theme';

export function NoteModal({
  visible,
  item,
  onClose,
}: {
  visible: boolean;
  item: FeedItem | null;
  onClose: () => void;
}) {
  const { palette, appLanguage, strings, notes, saveNote, deleteNote } = useApp();
  const [body, setBody] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | undefined>(undefined);

  const segmentNotes = item ? notes.filter((n) => n.segmentId === item.segment.id) : [];

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      setBody('');
      setTagInput('');
      setEditingNoteId(undefined);
    }, 0);
    return () => clearTimeout(t);
  }, [visible, item?.segment.id]);

  if (!item) return null;

  const workTitle = getLocalizedWorkTitle(item.work, appLanguage);
  const sourceRef = getLocalizedSourceRef(item.segment, appLanguage);

  const handleCloseAttempt = () => {
    if (body.trim().length > 0) {
      Alert.alert(strings.noteModal.unsavedTitle, strings.noteModal.unsavedBody, [
        { text: strings.noteModal.keepEditing, style: 'cancel' },
        { text: strings.noteModal.discard, style: 'destructive', onPress: onClose },
      ]);
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (!body.trim()) return;
    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await saveNote(item.segment.id, body, tags, editingNoteId);
    setBody('');
    setTagInput('');
    setEditingNoteId(undefined);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleCloseAttempt}>
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: palette.primary }]}>{strings.noteModal.title}</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              {workTitle} · {sourceRef} ({strings.noteModal.subtitleSuffix})
            </Text>
          </View>
          <Pressable
            onPress={handleCloseAttempt}
            accessibilityRole="button"
            accessibilityLabel={strings.noteModal.discard}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={palette.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            placeholder={strings.noteModal.bodyPlaceholder}
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.textArea,
              {
                color: palette.textPrimary,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          />
          <TextInput
            value={tagInput}
            onChangeText={setTagInput}
            placeholder={strings.noteModal.tagsPlaceholder}
            placeholderTextColor={palette.textSecondary}
            style={[
              styles.input,
              {
                color: palette.textPrimary,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          />

          <Pressable
            onPress={handleSave}
            disabled={!body.trim()}
            accessibilityRole="button"
            accessibilityLabel={strings.noteModal.saveBtn}
            style={[
              styles.saveBtn,
              getLiquidGlassButtonStyle(body.trim() ? 'primary' : 'secondary', palette.mode),
              !body.trim() && { opacity: 0.55 },
            ]}
          >
            <Text style={{ color: body.trim() ? '#FFFFFF' : palette.textSecondary, fontWeight: '700', fontSize: 14 }}>
              {editingNoteId ? strings.noteModal.updateBtn : strings.noteModal.saveBtn}
            </Text>
          </Pressable>

          <Text style={[styles.sectionTitle, { color: palette.primary }]}>
            {strings.noteModal.existingTitle(segmentNotes.length)}
          </Text>
          {segmentNotes.length === 0 ? (
            <Text style={{ color: palette.textSecondary, fontSize: 14 }}>
              {strings.noteModal.empty}
            </Text>
          ) : (
            segmentNotes.map((n) => (
              <View
                key={n.id}
                style={[styles.noteCard, { borderBottomColor: palette.border }]}
              >
                <Text style={{ color: palette.textPrimary, fontSize: 15, lineHeight: 22 }}>{n.body}</Text>
                {n.tags.length > 0 && (
                  <Text style={{ color: palette.accent, fontSize: 12 }}>
                    #{n.tags.join(' #')}
                  </Text>
                )}
                <View style={styles.noteFooter}>
                  <Text style={{ color: palette.textSecondary, fontSize: 11 }}>
                    {new Date(n.updatedAt).toLocaleString()}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <Pressable
                      onPress={() => {
                        setEditingNoteId(n.id);
                        setBody(n.body);
                        setTagInput(n.tags.join(', '));
                      }}
                    >
                      <Text style={{ color: palette.primary, fontWeight: '600', fontSize: 13 }}>
                        {strings.noteModal.edit}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => deleteNote(n.id)}>
                      <Text style={{ color: palette.danger, fontWeight: '600', fontSize: 13 }}>
                        {strings.noteModal.del}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 48 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  closeBtn: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  textArea: {
    borderWidth: 1,
    borderRadius: LIQUID_RADIUS,
    padding: 12,
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderRadius: LIQUID_RADIUS,
    padding: 10,
    minHeight: 40,
    fontSize: 14,
  },
  saveBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: LIQUID_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 10 },
  noteCard: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
});
