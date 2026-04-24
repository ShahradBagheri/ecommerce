# i18n (Internationalization) Implementation Guide

This project uses **react-i18next** for internationalization, allowing the application to support multiple languages.

## Project Structure

```
src/
├── i18n/
│   └── config.js                 # i18n configuration file
├── locales/
│   ├── en/
│   │   └── translation.json      # English translations
│   ├── es/
│   │   └── translation.json      # Spanish translations
│   └── fr/
│       └── translation.json      # French translations
├── components/
│   └── LanguageSwitcher.tsx      # Language switcher component
└── main.tsx                       # App entry point (imports i18n config)
```

## How It Works

### 1. **Translation Files** (`locales/[lang]/translation.json`)
Each language has a JSON file containing all translatable strings organized by namespace:

```json
{
  "navbar": {
    "home": "Home",
    "products": "Products"
  },
  "product": {
    "addToCart": "Add to Cart"
  }
}
```

### 2. **i18n Configuration** (`i18n/config.js`)
- Initializes i18next with all language resources
- Sets the default language (English)
- Loads language preference from localStorage

### 3. **Using Translations in Components**

Use the `useTranslation` hook to access translations:

```jsx
import { useTranslation } from 'react-i18next'

export default function MyComponent() {
  const { t, i18n } = useTranslation()

  return (
    <div>
      <h1>{t('navbar.home')}</h1>
      <p>Current language: {i18n.language}</p>
    </div>
  )
}
```

### 4. **Language Switcher Component** (`components/LanguageSwitcher.tsx`)
The LanguageSwitcher component allows users to change the application language:
- Displays available languages
- Changes language globally
- Saves language preference to localStorage
- Persists across page refreshes

## Adding New Translations

### Step 1: Add to Translation Files
Update each language file with new translations:

**`locales/en/translation.json`**
```json
{
  "footer": {
    "copyright": "© 2024 Blueberry"
  }
}
```

**`locales/es/translation.json`**
```json
{
  "footer": {
    "copyright": "© 2024 Blueberry"
  }
}
```

**`locales/fr/translation.json`**
```json
{
  "footer": {
    "copyright": "© 2024 Blueberry"
  }
}
```

### Step 2: Use in Component
```jsx
import { useTranslation } from 'react-i18next'

export default function Footer() {
  const { t } = useTranslation()
  
  return <footer>{t('footer.copyright')}</footer>
}
```

## Adding a New Language

### Step 1: Create Language Directory
```
src/locales/
├── de/                           # New German language
│   └── translation.json
```

### Step 2: Create Translation File
Create `src/locales/de/translation.json` with all translations (copy structure from English):

```json
{
  "navbar": { ... },
  "product": { ... },
  "auth": { ... },
  "common": { ... }
}
```

### Step 3: Import and Register
Update `src/i18n/config.js`:

```javascript
import deTranslation from './locales/de/translation.json'

const resources = {
  // ... existing languages
  de: {
    translation: deTranslation,
  },
}
```

### Step 4: Add to Language Switcher
Update `src/components/LanguageSwitcher.tsx`:

```jsx
const languages = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },  // Add new language
]
```

## API Reference

### `useTranslation()` Hook

```jsx
const { t, i18n } = useTranslation()
```

**Returns:**
- `t(key)` - Function to translate a key
- `i18n.language` - Current language code
- `i18n.changeLanguage(lang)` - Change language programmatically

### Translation Key Format
Use dot notation for nested keys:
```javascript
t('navbar.home')        // Returns value from navbar.home
t('product.addToCart')  // Returns value from product.addToCart
```

## Best Practices

1. **Organize translations by feature/namespace** - Group related translations together
   ```json
   {
     "navbar": { ... },
     "product": { ... },
     "cart": { ... }
   }
   ```

2. **Use consistent naming conventions** - Use camelCase for nested keys
   ```javascript
   t('cart.addToCart')  // ✓ Good
   t('add_to_cart')     // ✗ Not organized
   ```

3. **Keep translations in separate files** - Easier to maintain and translate
   ```
   locales/
   ├── [lang]/
   │   └── translation.json
   ```

4. **Always provide a fallback language** - English is set as fallback in config

5. **Test all languages** - Ensure translations display correctly

6. **Use localStorage** - Language preference persists across sessions

## Common Use Cases

### Conditional Translation
```jsx
const greeting = i18n.language === 'es' ? 'Hola' : 'Hello'
```

### Formatted Strings (Interpolation)
Update translation file:
```json
{
  "greeting": "Hello {{name}}"
}
```

Use in component:
```jsx
t('greeting', { name: 'John' })  // "Hello John"
```

### Pluralization
```jsx
const count = 5
t('items_count', { count })  // Automatically handles singular/plural
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Translations not updating | Clear browser cache and localStorage |
| Key shows instead of translation | Verify key exists in all language files |
| Language not persisting | Check if localStorage is enabled |
| Missing translations | Check JSON syntax in translation files |

## Resources

- [react-i18next Documentation](https://react.i18next.com/)
- [i18next Documentation](https://www.i18next.com/)
- [JSON Format Reference](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Objects/JSON)
