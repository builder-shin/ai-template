// The slate theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in slate.settings.json and the generated slate.settings.ts;
// change them with `astryx experimental theme editor set slate ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {slateSettings} from './slate.settings';

export const slateTheme = defineTheme({
  extends: slateSettings,
  name: 'slate',
});
