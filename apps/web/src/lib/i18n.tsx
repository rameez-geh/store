import * as React from 'react';
import { DirectionProvider } from '@/components/ui/direction';
import { ApiError } from './api';

// UI text only. The API and database stay English; enums are translated here.
const en = {
  appName: 'GEH Store',
  companyName: 'Gulf Engineering House',
  loading: 'Loading…',
  cancel: 'Cancel',
  saveChanges: 'Save changes',
  tryAgain: 'Try again',

  required: 'This field is required.',
  emailInvalid: 'Enter a valid email address, for example name@company.com.',
  passwordLength: 'Use 8 to 64 characters.',
  passwordsDontMatch: 'The two passwords do not match.',
  nameLength: 'Enter a name of up to 100 characters.',

  errorGeneric:
    'Something went wrong. Try again, and tell your administrator if it keeps happening.',
  errorNetwork: 'Cannot reach the server. Check your connection and try again.',
  errorForbidden: 'You do not have permission to do this.',
  errorNotFound: 'This user no longer exists. Refresh the page.',
  errorRateLimit: 'Too many attempts. Wait a minute and try again.',
  errorEmailInUse: 'Another user already has this email.',
  errorLastAdmin: 'This is the last active admin. Add another admin before deactivating this one.',
  errorWrongCurrentPassword: 'The current password is incorrect.',
  errorSamePassword: 'The new password must be different from the current one.',

  signInTitle: 'Sign in',
  signInDescription: 'Use the email and password your administrator gave you.',
  email: 'Email',
  password: 'Password',
  signIn: 'Sign in',
  signInFailed:
    'The email or password is incorrect, or the account is locked or deactivated. After 5 wrong attempts an account is locked for 15 minutes.',
  signInHelp: 'Forgot your password? Ask your administrator to reset it.',

  changePasswordTitle: 'Change your password',
  changePasswordForced:
    'Your administrator gave you a temporary password. Choose your own password to continue.',
  changePasswordDescription: 'You stay signed in on this device. Other devices are signed out.',
  currentPassword: 'Current password',
  newPassword: 'New password',
  repeatNewPassword: 'Repeat new password',
  passwordHint: '8 to 64 characters. A short sentence is easy to remember and hard to guess.',
  changePassword: 'Change password',
  passwordChanged: 'Password changed.',

  navHome: 'Home',
  navUsers: 'Users',
  navActivity: 'Activity log',
  mainMenu: 'Main menu',
  accountMenu: 'Account menu for {name}',
  language: 'Language',
  appearance: 'Appearance',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'Same as this device',
  signOut: 'Sign out',
  signOutEverywhere: 'Sign out of all devices',
  signOutEverywhereTitle: 'Sign out of all devices?',
  signOutEverywhereText:
    'You will be signed out here and on every other computer or phone where you are signed in.',

  role_SUPERADMIN: 'Super admin',
  role_ADMIN: 'Admin',
  role_STOREKEEPER: 'Storekeeper',
  role_MANAGER: 'Manager',
  role_TECHNICIAN: 'Technician',

  welcome: 'Welcome, {name}',
  homeIntro: 'GEH Store is where Gulf Engineering House tracks its inventory and equipment.',
  yourAccount: 'Your account',
  role: 'Role',
  comingSoonTitle: 'Inventory features are coming soon',
  comingSoonText:
    'For now you can change your password and see recent activity. Inventory screens will appear here when they are ready.',
  manageUsersText: 'Add people, reset passwords, and control who can sign in.',
  viewUsersText: 'See everyone who can sign in.',
  activityText: 'See who signed in and what changed.',
  changePasswordText: 'Choose a new password for your account.',
  open: 'Open',

  usersTitle: 'Users',
  searchUsers: 'Search by name or email',
  addUser: 'Add user',
  fullName: 'Full name',
  status: 'Status',
  actions: 'Actions',
  you: 'You',
  statusActive: 'Active',
  statusDeactivated: 'Deactivated',
  statusLocked: 'Locked until {time}',
  statusTemporaryPassword: 'Temporary password',
  noUsersMatch: 'No users match “{query}”.',
  noUsersMatchHint: 'Check the spelling, or search by part of the name or email.',
  actionsFor: 'Actions for {name}',
  editDetails: 'Edit details',
  resetPassword: 'Reset password',
  unlockAccount: 'Unlock account',
  signOutUser: 'Sign out of all devices',
  deactivate: 'Deactivate',
  reactivate: 'Reactivate',

  addUserDescription:
    'The person signs in with this email and the temporary password, then chooses their own password.',
  temporaryPassword: 'Temporary password',
  temporaryPasswordHint:
    '8 to 64 characters. Give it to the person directly. They must change it when they first sign in.',
  userAdded: '{name} was added.',
  editUserTitle: 'Edit {name}',
  changesSaved: 'Changes saved.',
  resetPasswordTitle: 'Reset password for {name}',
  resetPasswordDescription:
    'They are signed out everywhere and must choose a new password when they next sign in.',
  passwordReset: 'Password reset. Give {name} the temporary password.',
  deactivateTitle: 'Deactivate {name}?',
  deactivateText:
    'They are signed out immediately and cannot sign in until reactivated. Their history is kept.',
  userDeactivated: '{name} was deactivated.',
  userReactivated: '{name} can sign in again.',
  userUnlocked: '{name} was unlocked and can sign in now.',
  signOutUserTitle: 'Sign {name} out of all devices?',
  signOutUserText: 'They will need to sign in again on every device.',
  userSignedOut: '{name} was signed out of all devices.',

  activityTitle: 'Activity log',
  activityDescription: 'Sign-ins and changes to user accounts, newest first.',
  dateTime: 'Date and time (Riyadh)',
  whatHappened: 'What happened',
  doneBy: 'Done by',
  userAffected: 'User affected',
  notSignedIn: 'Not signed in',
  serverCommand: 'Server command',
  noActivity: 'No activity yet',
  noActivityHint: 'Sign-ins and account changes will be listed here.',
  showing: 'Showing {from} to {to} of {total}',
  previous: 'Previous',
  next: 'Next',

  action_LOGIN_SUCCEEDED: 'Signed in',
  action_LOGIN_FAILED: 'Failed sign-in',
  action_ACCOUNT_LOCKED: 'Account locked after 5 failed sign-ins',
  action_LOGOUT: 'Signed out',
  action_LOGOUT_ALL: 'Signed out of all devices',
  action_REFRESH_TOKEN_REUSED: 'Session ended for security',
  action_PASSWORD_CHANGED: 'Changed own password',
  action_USER_CREATED: 'Added user',
  action_USER_UPDATED: 'Edited user',
  action_USER_DEACTIVATED: 'Deactivated user',
  action_USER_REACTIVATED: 'Reactivated user',
  action_PASSWORD_RESET: 'Reset password',
  action_USER_UNLOCKED: 'Unlocked account',
  action_SESSIONS_REVOKED: 'Signed user out of all devices',
  action_SUPERADMIN_CREATED: 'Super admin created',
  action_SUPERADMIN_PASSWORD_RESET: 'Super admin password reset',
};

export type MessageKey = keyof typeof en;

// Typed against English, so a missing Arabic string fails the build.
const ar: Record<MessageKey, string> = {
  appName: 'GEH Store',
  // shortcut: official Arabic company name unknown, update when the owner supplies it.
  companyName: 'Gulf Engineering House',
  loading: 'جارٍ التحميل…',
  cancel: 'إلغاء',
  saveChanges: 'حفظ التغييرات',
  tryAgain: 'حاول مرة أخرى',

  required: 'هذا الحقل مطلوب.',
  emailInvalid: 'أدخل بريدًا إلكترونيًا صحيحًا، مثل name@company.com.',
  passwordLength: 'استخدم من 8 إلى 64 حرفًا.',
  passwordsDontMatch: 'كلمتا المرور غير متطابقتين.',
  nameLength: 'أدخل اسمًا لا يزيد عن 100 حرف.',

  errorGeneric: 'حدث خطأ ما. حاول مرة أخرى، وأبلغ المسؤول إذا تكرر ذلك.',
  errorNetwork: 'تعذر الاتصال بالخادم. تحقق من الاتصال وحاول مرة أخرى.',
  errorForbidden: 'ليست لديك صلاحية للقيام بذلك.',
  errorNotFound: 'هذا المستخدم لم يعد موجودًا. حدّث الصفحة.',
  errorRateLimit: 'محاولات كثيرة جدًا. انتظر دقيقة ثم حاول مرة أخرى.',
  errorEmailInUse: 'هذا البريد الإلكتروني مستخدم لدى مستخدم آخر.',
  errorLastAdmin: 'هذا آخر مسؤول نشط. أضف مسؤولًا آخر قبل إلغاء تفعيل هذا الحساب.',
  errorWrongCurrentPassword: 'كلمة المرور الحالية غير صحيحة.',
  errorSamePassword: 'يجب أن تختلف كلمة المرور الجديدة عن الحالية.',

  signInTitle: 'تسجيل الدخول',
  signInDescription: 'استخدم البريد الإلكتروني وكلمة المرور اللذين أعطاك إياهما المسؤول.',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  signIn: 'تسجيل الدخول',
  signInFailed:
    'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو الحساب مقفل أو غير مفعّل. بعد 5 محاولات خاطئة يُقفل الحساب لمدة 15 دقيقة.',
  signInHelp: 'نسيت كلمة المرور؟ اطلب من المسؤول إعادة تعيينها.',

  changePasswordTitle: 'غيّر كلمة المرور',
  changePasswordForced: 'أعطاك المسؤول كلمة مرور مؤقتة. اختر كلمة مرور خاصة بك للمتابعة.',
  changePasswordDescription:
    'ستبقى مسجلًا للدخول على هذا الجهاز، وسيتم تسجيل خروجك من الأجهزة الأخرى.',
  currentPassword: 'كلمة المرور الحالية',
  newPassword: 'كلمة المرور الجديدة',
  repeatNewPassword: 'أعد كتابة كلمة المرور الجديدة',
  passwordHint: 'من 8 إلى 64 حرفًا. الجملة القصيرة سهلة التذكر وصعبة التخمين.',
  changePassword: 'تغيير كلمة المرور',
  passwordChanged: 'تم تغيير كلمة المرور.',

  navHome: 'الرئيسية',
  navUsers: 'المستخدمون',
  navActivity: 'سجل النشاط',
  mainMenu: 'القائمة الرئيسية',
  accountMenu: 'قائمة حساب {name}',
  language: 'اللغة',
  appearance: 'المظهر',
  themeLight: 'فاتح',
  themeDark: 'داكن',
  themeSystem: 'مثل هذا الجهاز',
  signOut: 'تسجيل الخروج',
  signOutEverywhere: 'تسجيل الخروج من جميع الأجهزة',
  signOutEverywhereTitle: 'تسجيل الخروج من جميع الأجهزة؟',
  signOutEverywhereText: 'سيتم تسجيل خروجك هنا ومن كل جهاز كمبيوتر أو هاتف آخر سجلت الدخول منه.',

  role_SUPERADMIN: 'المسؤول الأعلى',
  role_ADMIN: 'مسؤول',
  role_STOREKEEPER: 'أمين المستودع',
  role_MANAGER: 'مدير',
  role_TECHNICIAN: 'فني',

  welcome: 'مرحبًا، {name}',
  homeIntro: 'GEH Store هو نظام Gulf Engineering House لتتبع المخزون والمعدات.',
  yourAccount: 'حسابك',
  role: 'الدور',
  comingSoonTitle: 'ميزات المخزون قادمة قريبًا',
  comingSoonText:
    'يمكنك الآن تغيير كلمة المرور ومشاهدة النشاط الأخير. ستظهر شاشات المخزون هنا عندما تصبح جاهزة.',
  manageUsersText: 'أضف الأشخاص، وأعد تعيين كلمات المرور، وتحكم في من يمكنه تسجيل الدخول.',
  viewUsersText: 'اعرض كل من يمكنه تسجيل الدخول.',
  activityText: 'اعرف من سجل الدخول وما الذي تغيّر.',
  changePasswordText: 'اختر كلمة مرور جديدة لحسابك.',
  open: 'فتح',

  usersTitle: 'المستخدمون',
  searchUsers: 'ابحث بالاسم أو البريد الإلكتروني',
  addUser: 'إضافة مستخدم',
  fullName: 'الاسم الكامل',
  status: 'الحالة',
  actions: 'الإجراءات',
  you: 'أنت',
  statusActive: 'نشط',
  statusDeactivated: 'غير مفعّل',
  statusLocked: 'مقفل حتى {time}',
  statusTemporaryPassword: 'كلمة مرور مؤقتة',
  noUsersMatch: 'لا يوجد مستخدمون يطابقون “{query}”.',
  noUsersMatchHint: 'تحقق من الإملاء، أو ابحث بجزء من الاسم أو البريد الإلكتروني.',
  actionsFor: 'إجراءات {name}',
  editDetails: 'تعديل البيانات',
  resetPassword: 'إعادة تعيين كلمة المرور',
  unlockAccount: 'فتح قفل الحساب',
  signOutUser: 'تسجيل الخروج من جميع الأجهزة',
  deactivate: 'إلغاء التفعيل',
  reactivate: 'إعادة التفعيل',

  addUserDescription:
    'يسجل الشخص الدخول بهذا البريد الإلكتروني وكلمة المرور المؤقتة، ثم يختار كلمة مرور خاصة به.',
  temporaryPassword: 'كلمة المرور المؤقتة',
  temporaryPasswordHint:
    'من 8 إلى 64 حرفًا. سلّمها للشخص مباشرة، ويجب عليه تغييرها عند أول تسجيل دخول.',
  userAdded: 'تمت إضافة {name}.',
  editUserTitle: 'تعديل {name}',
  changesSaved: 'تم حفظ التغييرات.',
  resetPasswordTitle: 'إعادة تعيين كلمة مرور {name}',
  resetPasswordDescription:
    'سيتم تسجيل خروجه من كل مكان، ويجب عليه اختيار كلمة مرور جديدة عند تسجيل الدخول التالي.',
  passwordReset: 'تمت إعادة تعيين كلمة المرور. سلّم {name} كلمة المرور المؤقتة.',
  deactivateTitle: 'إلغاء تفعيل {name}؟',
  deactivateText: 'سيتم تسجيل خروجه فورًا ولن يتمكن من الدخول حتى تتم إعادة تفعيله. يُحتفظ بسجله.',
  userDeactivated: 'تم إلغاء تفعيل {name}.',
  userReactivated: 'يمكن لـ {name} تسجيل الدخول مرة أخرى.',
  userUnlocked: 'تم فتح قفل حساب {name} ويمكنه تسجيل الدخول الآن.',
  signOutUserTitle: 'تسجيل خروج {name} من جميع الأجهزة؟',
  signOutUserText: 'سيحتاج إلى تسجيل الدخول مرة أخرى على كل جهاز.',
  userSignedOut: 'تم تسجيل خروج {name} من جميع الأجهزة.',

  activityTitle: 'سجل النشاط',
  activityDescription: 'عمليات تسجيل الدخول والتغييرات على حسابات المستخدمين، الأحدث أولًا.',
  dateTime: 'التاريخ والوقت (الرياض)',
  whatHappened: 'ما الذي حدث',
  doneBy: 'بواسطة',
  userAffected: 'المستخدم المعني',
  notSignedIn: 'غير مسجل الدخول',
  serverCommand: 'أمر من الخادم',
  noActivity: 'لا يوجد نشاط بعد',
  noActivityHint: 'ستظهر هنا عمليات تسجيل الدخول وتغييرات الحسابات.',
  showing: 'عرض {from} إلى {to} من {total}',
  previous: 'السابق',
  next: 'التالي',

  action_LOGIN_SUCCEEDED: 'تسجيل دخول',
  action_LOGIN_FAILED: 'محاولة دخول فاشلة',
  action_ACCOUNT_LOCKED: 'قفل الحساب بعد 5 محاولات فاشلة',
  action_LOGOUT: 'تسجيل خروج',
  action_LOGOUT_ALL: 'تسجيل الخروج من جميع الأجهزة',
  action_REFRESH_TOKEN_REUSED: 'إنهاء الجلسة لأسباب أمنية',
  action_PASSWORD_CHANGED: 'تغيير كلمة المرور الخاصة',
  action_USER_CREATED: 'إضافة مستخدم',
  action_USER_UPDATED: 'تعديل مستخدم',
  action_USER_DEACTIVATED: 'إلغاء تفعيل مستخدم',
  action_USER_REACTIVATED: 'إعادة تفعيل مستخدم',
  action_PASSWORD_RESET: 'إعادة تعيين كلمة المرور',
  action_USER_UNLOCKED: 'فتح قفل حساب',
  action_SESSIONS_REVOKED: 'تسجيل خروج مستخدم من جميع الأجهزة',
  action_SUPERADMIN_CREATED: 'إنشاء المسؤول الأعلى',
  action_SUPERADMIN_PASSWORD_RESET: 'إعادة تعيين كلمة مرور المسؤول الأعلى',
};

export type Language = 'en' | 'ar';
const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, ar };

// Gregorian calendar and Latin digits in both languages, so dates match the English records.
const DATE_FORMATS: Record<Language, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    dateStyle: 'medium',
    timeStyle: 'short',
  }),
  ar: new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    timeZone: 'Asia/Riyadh',
    dateStyle: 'medium',
    timeStyle: 'short',
  }),
};

// Known API messages (always English) mapped to translated ones.
const API_MESSAGES: Record<string, MessageKey> = {
  'Email already in use': 'errorEmailInUse',
  'The last active ADMIN cannot be deactivated': 'errorLastAdmin',
  'Current password is incorrect': 'errorWrongCurrentPassword',
  'New password must differ from the current one': 'errorSamePassword',
};

export function translate(
  language: Language,
  key: MessageKey,
  values: Record<string, string | number> = {},
): string {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (_, name: string) =>
    String(values[name] ?? ''),
  );
}

// Turns any thrown error into a sentence the user can act on.
export function errorKey(error: unknown): MessageKey {
  if (!(error instanceof ApiError)) return 'errorNetwork';
  const known = API_MESSAGES[error.message];
  if (known) return known;
  if (error.status === 403) return 'errorForbidden';
  if (error.status === 404) return 'errorNotFound';
  if (error.status === 429) return 'errorRateLimit';
  return 'errorGeneric';
}

interface I18n {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: MessageKey, values?: Record<string, string | number>) => string;
  formatDateTime: (iso: string) => string;
}

const I18nContext = React.createContext<I18n | null>(null);
const STORAGE_KEY = 'language';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = React.useState<Language>(() =>
    localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en',
  );
  const direction = language === 'ar' ? 'rtl' : 'ltr';

  React.useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);

  const value = React.useMemo<I18n>(
    () => ({
      language,
      setLanguage: (next) => {
        localStorage.setItem(STORAGE_KEY, next);
        setLanguageState(next);
      },
      t: (key, values) => translate(language, key, values),
      formatDateTime: (iso) => DATE_FORMATS[language].format(new Date(iso)),
    }),
    [language],
  );

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18n {
  const context = React.useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within an I18nProvider');
  return context;
}
