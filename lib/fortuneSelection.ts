import { FortuneElementIdSchema, FortuneRequestSchema, type FortuneRequest, type ThemeId } from './api/fortuneApi.ts';

export type FortuneSelection = FortuneRequest & { browsingThemeId: ThemeId };

export function selectTheme(selection: FortuneSelection, themeId: ThemeId): FortuneSelection {
    return selection.browsingThemeId === themeId ? selection : { ...selection, browsingThemeId: themeId };
}

export function toggleFortuneElement(selection: FortuneSelection, id: FortuneRequest['selectedElementIds'][number]): FortuneSelection {
    const { selectedElementIds } = selection;
    if (selectedElementIds.includes(id)) {
        return { ...selection, selectedElementIds: selectedElementIds.filter((value) => value !== id) };
    }
    if (selectedElementIds.length >= 3) return selection;
    if (!FortuneElementIdSchema.safeParse(id).success) return selection;
    return { ...selection, selectedElementIds: [...selectedElementIds, id] };
}

export function canDrawFortune(selection: FortuneSelection, isPending: boolean) {
    return !isPending && FortuneRequestSchema.safeParse(selection).success;
}
