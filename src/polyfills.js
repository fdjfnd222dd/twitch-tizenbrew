// Small gaps in Chromium 69 (Tizen 5.5) that the Twitch TV app may touch.
export function installPolyfills() {
  var g = window;

  if (typeof g.structuredClone !== 'function') {
    // JSON fallback: enough for plain data objects.
    g.structuredClone = function (value) {
      return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    };
  }

  var I = g.Intl;
  if (I && typeof I.ListFormat !== 'function') {
    var ListFormat = function (locale, options) {
      this.options = options || {};
      this.locale = locale;
    };
    ListFormat.prototype.format = function (list) {
      var items = Array.prototype.slice.call(list || []).map(String);
      if (items.length < 2) return items.join('');
      var word = this.options.type === 'disjunction' ? ' or ' : this.options.type === 'unit' ? ', ' : ' and ';
      return items.slice(0, -1).join(', ') + (items.length > 2 && word !== ', ' ? ',' : '') + word + items[items.length - 1];
    };
    ListFormat.prototype.formatToParts = function (list) {
      return [{ type: 'literal', value: this.format(list) }];
    };
    ListFormat.prototype.resolvedOptions = function () {
      return { locale: this.locale || 'en', type: this.options.type || 'conjunction', style: this.options.style || 'long' };
    };
    ListFormat.supportedLocalesOf = function () { return ['en']; };
    I.ListFormat = ListFormat;
  }
}
