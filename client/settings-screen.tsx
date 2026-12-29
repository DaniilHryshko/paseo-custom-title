import { strings } from "./strings";
import { useTranslation } from "@getpaseo/plugin/client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TextInput, View } from "react-native";
import {
  useRpc,
  useSettings,
  type PluginSurfaceProps,
  type SettingsState,
} from "@getpaseo/plugin/client";
import {
  SettingsAction,
  SettingsCard,
  SettingsInput,
  SettingsRow,
  SettingsSection,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { modelStatusRpc } from "../shared/contracts";
import {
  DEFAULT_MAX_LENGTH,
  DEFAULT_TITLE_INSTRUCTIONS,
  titleSettings,
} from "../shared/settings";

type ReadySettings = Extract<SettingsState<typeof titleSettings.schema>, { status: "ready" }>;

interface ModelStatusView {
  loading: boolean;
  summary: string;
  error: string | null;
}

function SettingsControls({
  settings,
  theme,
}: {
  settings: ReadySettings;
  theme: PluginSurfaceProps["theme"];
}) {
  const { t } = useTranslation(strings);
  const callModelStatus = useRpc(modelStatusRpc);
  const [promptDraft, setPromptDraft] = useState(settings.values.promptInstructions);
  const [maxLenDraft, setMaxLenDraft] = useState(String(settings.values.maxLength));
  const [draftRevision, setDraftRevision] = useState(settings.revision);
  const [localError, setLocalError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatusView>({
    loading: true,
    summary: t("reading"),
    error: null,
  });

  useEffect(() => {
    if (settings.revision !== draftRevision) {
      setPromptDraft(settings.values.promptInstructions);
      setMaxLenDraft(String(settings.values.maxLength));
      setDraftRevision(settings.revision);
    }
  }, [settings.revision, settings.values.promptInstructions, settings.values.maxLength, draftRevision]);

  const loadModelStatus = useCallback(async () => {
    setModelStatus({
      loading: true,
      summary: t("reading"),
      error: null,
    });
    try {
      const res = await callModelStatus({});
      if (res.error) {
        setModelStatus({ loading: false, summary: t("unavailable"), error: res.error });
        return;
      }
      const modeLabel = res.mode === "manual" ? t("manual") : t("automatic");
      const first = res.candidates[0];
      const summary = first
        ? `${modeLabel} · ${first.provider}/${first.model}${first.thinkingOptionId ? ` (${first.thinkingOptionId})` : ""}`
        : `${modeLabel} · ${t("missing")}`;
      setModelStatus({ loading: false, summary, error: null });
    } catch (error) {
      setModelStatus({
        loading: false,
        summary: t("unavailable"),
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }, [callModelStatus, t]);

  useEffect(() => {
    void loadModelStatus();
  }, [loadModelStatus]);

  const styles = useMemo(
    () => ({
      text: { color: theme.colors.foreground, fontSize: 14 },
      notice: { color: theme.colors.foregroundMuted, fontSize: 13, marginTop: 6 },
      promptBox: {
        color: theme.colors.foreground,
        backgroundColor: theme.colors.surface1,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        minHeight: 110,
        fontSize: 14,
        textAlignVertical: "top" as const,
      },
    }),
    [theme],
  );

  const saveBoolean = useCallback(
    (
      key:
        | "enabled"
        | "respectRepoPaseoJson"
        | "autoNameEmptyWorkspace"
        | "retitleFocusRecent"
        | "renameAgentTab",
      value: boolean,
    ) => {
      setSavedNotice(null);
      void settings.save({ ...settings.values, [key]: value }, settings.revision);
    },
    [settings],
  );

  const handleSavePrompt = useCallback(async () => {
    setLocalError(null);
    setSavedNotice(null);

    const trimmedPrompt = promptDraft.trim();
    if (!trimmedPrompt) {
      setLocalError(t("emptyError"));
      return;
    }

    const parsedMax = Number.parseInt(maxLenDraft.trim(), 10);
    if (!Number.isFinite(parsedMax) || parsedMax < 8 || parsedMax > 80) {
      setLocalError(t("lengthError"));
      return;
    }

    const ok = await settings.save(
      {
        ...settings.values,
        promptInstructions: trimmedPrompt,
        maxLength: parsedMax,
      },
      draftRevision,
    );
    if (ok) {
      setSavedNotice(t("savedNotice"));
    }
  }, [promptDraft, maxLenDraft, settings, draftRevision, t]);

  const handleResetDefaults = useCallback(async () => {
    setLocalError(null);
    setSavedNotice(null);
    const ok = await settings.save(
      {
        ...settings.values,
        promptInstructions: DEFAULT_TITLE_INSTRUCTIONS,
        maxLength: DEFAULT_MAX_LENGTH,
      },
      settings.revision,
    );
    if (ok) {
      setPromptDraft(DEFAULT_TITLE_INSTRUCTIONS);
      setMaxLenDraft(String(DEFAULT_MAX_LENGTH));
      setSavedNotice(t("resetNotice"));
    }
  }, [settings, t]);

  const dirty =
    promptDraft.trim() !== settings.values.promptInstructions ||
    maxLenDraft.trim() !== String(settings.values.maxLength);

  return (
    <View>
      <SettingsSection title={t("model")}>
        <SettingsCard>
          <SettingsRow
            label={t("active")}
            hint={t("modelHint")}
            error={modelStatus.error ?? undefined}
          >
            <Text style={styles.text}>{modelStatus.summary}</Text>
          </SettingsRow>
          <SettingsAction
            label={t("refreshStatus")}
            actionLabel={modelStatus.loading ? t("refreshing") : t("refresh")}
            disabled={modelStatus.loading}
            onPress={() => void loadModelStatus()}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t("behavior")}>
        <SettingsCard>
          <SettingsSwitch
            label={t("enable")}
            hint={t("enableHint")}
            value={settings.values.enabled}
            disabled={settings.saving}
            onValueChange={(v) => saveBoolean("enabled", v)}
          />
          <SettingsSwitch
            label={t("respect")}
            hint={t("respectHint")}
            value={settings.values.respectRepoPaseoJson}
            disabled={settings.saving}
            onValueChange={(v) => saveBoolean("respectRepoPaseoJson", v)}
          />
          <SettingsSwitch
            label={t("empty")}
            hint={t("emptyHint")}
            value={settings.values.autoNameEmptyWorkspace}
            disabled={settings.saving}
            onValueChange={(v) => saveBoolean("autoNameEmptyWorkspace", v)}
          />
          <SettingsSwitch
            label={t("recent")}
            hint={t("recentHint")}
            value={settings.values.retitleFocusRecent}
            disabled={settings.saving}
            onValueChange={(v) => saveBoolean("retitleFocusRecent", v)}
          />
          <SettingsSwitch
            label={t("mirror")}
            hint={t("mirrorHint")}
            value={settings.values.renameAgentTab}
            disabled={settings.saving}
            onValueChange={(v) => saveBoolean("renameAgentTab", v)}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t("prompt")}>
        <SettingsCard>
          <SettingsRow
            label={t("style")}
            hint={t("styleHint")}
            error={localError ?? settings.saveError ?? undefined}
          >
            <TextInput
              multiline
              value={promptDraft}
              onChangeText={(text) => {
                setPromptDraft(text);
                setSavedNotice(null);
              }}
              placeholder={DEFAULT_TITLE_INSTRUCTIONS}
              placeholderTextColor={theme.colors.foregroundMuted}
              editable={!settings.saving}
              style={styles.promptBox}
            />
            {savedNotice ? <Text style={styles.notice}>{savedNotice}</Text> : null}
          </SettingsRow>
          <SettingsInput
            key={`maxLen-${settings.revision}`}
            label={t("length")}
            initialValue={maxLenDraft}
            onChangeText={(text) => {
              setMaxLenDraft(text);
              setSavedNotice(null);
            }}
            disabled={settings.saving}
          />
          <SettingsAction
            label={t("savePrompt")}
            actionLabel={settings.saving ? t("saving") : dirty ? t("save") : t("saved")}
            disabled={settings.saving || !dirty}
            onPress={() => void handleSavePrompt()}
          />
          <SettingsAction
            label={t("resetPrompt")}
            actionLabel={t("reset")}
            disabled={settings.saving}
            onPress={() => void handleResetDefaults()}
          />
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}

export function CustomTitleSettings({ theme }: PluginSurfaceProps) {
  const { t } = useTranslation(strings);
  const settings = useSettings(titleSettings);
  const textStyle = useMemo(() => ({ color: theme.colors.foreground }), [theme]);

  if (settings.status === "loading") {
    return <Text style={textStyle}>{t("loading")}</Text>;
  }

  if (settings.status !== "ready") {
    return (
      <SettingsSection title={t("name")}>
        <SettingsCard>
          <SettingsRow label={t("failed")} error={settings.error}>
            <Text style={textStyle}>{t("recover")}</Text>
          </SettingsRow>
          <SettingsAction label={t("retry")} actionLabel={t("reload")} onPress={() => void settings.reload()} />
          {settings.status === "invalid" ? (
            <SettingsAction
              label={t("defaults")}
              actionLabel={t("resetAgain")}
              onPress={() => void settings.reset()}
            />
          ) : null}
        </SettingsCard>
      </SettingsSection>
    );
  }

  return <SettingsControls settings={settings} theme={theme} />;
}
