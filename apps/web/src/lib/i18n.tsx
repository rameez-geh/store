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
  activityDescription:
    'Sign-ins and changes, newest first. You see activity by people at your level or below.',
  dateTime: 'Date and time (Riyadh)',
  whatHappened: 'What happened',
  doneBy: 'Done by',
  userAffected: 'Affects',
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
  action_ROLE_CREATED: 'Added role',
  action_ROLE_UPDATED: 'Edited role',
  action_ROLE_DEACTIVATED: 'Deactivated role',
  action_ROLE_REACTIVATED: 'Reactivated role',
  action_PERMISSIONS_CHANGED: 'Changed role permissions',
  details: 'Details',
  changeLine: '{field} changed from {from} to {to}',
  change_email: 'Email',
  change_name: 'Name',
  change_role: 'Role',
  change_rank: 'Hierarchy number',
  change_nameAr: 'Arabic name',
  emptyValue: '(empty)',
  permAdded: 'Allowed: {list}',
  permRemoved: 'No longer allowed: {list}',
  reason_bad_password: 'Reason: wrong password',
  reason_locked: 'Reason: the account was locked',
  reason_inactive: 'Reason: the account is deactivated',
  lockedFor: 'Locked for {minutes} minutes, until {time}',
  createdAs: 'Role: {role}',
  rankLine: 'Hierarchy number: {rank}',
  fromIp: 'From IP address {ip}',
  roleAffected: 'Role: {name}',
  rolesCardText: 'Add roles and set their hierarchy numbers.',
  permissionsCardText: 'Choose what each role is allowed to do.',
  allActivity: 'All activity',
  category_security: 'Sign-ins and security',
  category_users: 'User and role changes',
  category_system: 'System',
  filterActivity: 'Show',

  errorRoleExists: 'Another role already has this name or hierarchy number.',
  errorRoleInUse: 'This role still has active users. Move or deactivate them first.',
  errorRoleInactive: 'The role of this user is deactivated. Reactivate the role first.',
  errorUnknownRole: 'This role is not available. Refresh the page.',
  roleNameLength: 'Enter a name of up to 50 characters.',
  rankInvalid: 'Enter a whole number from 1 to 1000.',

  navRoles: 'Roles',
  navPermissions: 'Permissions',
  rolesTitle: 'Roles',
  rolesDescription:
    'A role decides what a person can do. A lower hierarchy number means more power: people can only manage people whose role has a higher number than their own.',
  addRole: 'Add role',
  roleName: 'Role name',
  roleNameAr: 'Arabic name (optional)',
  roleNameArHint:
    'Shown instead of the English name when the screen is in Arabic. Leave empty to show the English name.',
  rank: 'Hierarchy number',
  rankHint: 'Lower means more power: 10 is above 20. Leave gaps so roles can be added in between.',
  activeUsers: 'Active users',
  editRole: 'Edit {name}',
  roleAdded: '{name} was added. Choose what it can do on the Permissions page.',
  roleDeactivated: '{name} was deactivated.',
  roleReactivated: '{name} can be given to people again.',
  deactivateRoleTitle: 'Deactivate {name}?',
  deactivateRoleText:
    'Nobody can be given this role until it is reactivated. Roles are never deleted.',
  roleFixed: 'Fixed',

  permissionsTitle: 'Permissions',
  permissionsDescription:
    'Choose what each role can do. A change applies the next time a person opens or refreshes a page. The Super admin can always do everything.',
  whatPeopleCanDo: 'What people can do',
  permissionsSaved: 'Permissions saved.',
  unsavedChanges: 'You have unsaved changes.',
  discardChanges: 'Discard changes',
  onlySuperAdmin: 'Only the Super admin',
  canDoFor: '{permission} for {role}',
  group_users: 'Users',
  group_roles: 'Roles',
  group_activity: 'Activity log',
  'perm_users.read': 'See the list of users',
  'perm_users.create': 'Add users',
  'perm_users.update': 'Edit user details and change roles',
  'perm_users.deactivate': 'Deactivate and reactivate users',
  'perm_users.reset_password': 'Reset passwords and unlock accounts',
  'perm_users.revoke_sessions': 'Sign users out of all devices',
  'perm_roles.read': 'See the list of roles (needed to choose a role for a user)',
  'perm_roles.manage': 'Add and edit roles and permissions',
  'perm_activity.read.security': 'See sign-in and security activity',
  'perm_activity.read.users': 'See changes to users and roles',
  'perm_activity.read.system': 'See system activity (backups, scheduled jobs)',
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
  action_ROLE_CREATED: 'إضافة دور',
  action_ROLE_UPDATED: 'تعديل دور',
  action_ROLE_DEACTIVATED: 'إلغاء تفعيل دور',
  action_ROLE_REACTIVATED: 'إعادة تفعيل دور',
  action_PERMISSIONS_CHANGED: 'تغيير صلاحيات دور',
  details: 'التفاصيل',
  changeLine: '{field}: تغيّر من {from} إلى {to}',
  change_email: 'البريد الإلكتروني',
  change_name: 'الاسم',
  change_role: 'الدور',
  change_rank: 'الرقم الهرمي',
  change_nameAr: 'الاسم بالعربية',
  emptyValue: '(فارغ)',
  permAdded: 'أصبح مسموحًا: {list}',
  permRemoved: 'لم يعد مسموحًا: {list}',
  reason_bad_password: 'السبب: كلمة مرور خاطئة',
  reason_locked: 'السبب: الحساب مقفل',
  reason_inactive: 'السبب: الحساب غير مفعّل',
  lockedFor: 'مقفل لمدة {minutes} دقيقة، حتى {time}',
  createdAs: 'الدور: {role}',
  rankLine: 'الرقم الهرمي: {rank}',
  fromIp: 'من عنوان IP ‏{ip}',
  roleAffected: 'الدور: {name}',
  rolesCardText: 'أضف أدوارًا وحدد أرقامها الهرمية.',
  permissionsCardText: 'اختر ما يُسمح لكل دور بفعله.',
  allActivity: 'كل النشاط',
  category_security: 'تسجيل الدخول والأمان',
  category_users: 'تغييرات المستخدمين والأدوار',
  category_system: 'النظام',
  filterActivity: 'عرض',

  errorRoleExists: 'يوجد دور آخر بنفس الاسم أو الرقم الهرمي.',
  errorRoleInUse: 'لا يزال لهذا الدور مستخدمون نشطون. انقلهم أو ألغِ تفعيلهم أولًا.',
  errorRoleInactive: 'دور هذا المستخدم غير مفعّل. أعد تفعيل الدور أولًا.',
  errorUnknownRole: 'هذا الدور غير متاح. حدّث الصفحة.',
  roleNameLength: 'أدخل اسمًا لا يزيد عن 50 حرفًا.',
  rankInvalid: 'أدخل عددًا صحيحًا من 1 إلى 1000.',

  navRoles: 'الأدوار',
  navPermissions: 'الصلاحيات',
  rolesTitle: 'الأدوار',
  rolesDescription:
    'يحدد الدور ما يمكن للشخص فعله. الرقم الهرمي الأقل يعني صلاحية أكبر: يمكن للأشخاص إدارة من يكون رقم دوره أعلى من رقم دورهم فقط.',
  addRole: 'إضافة دور',
  roleName: 'اسم الدور',
  roleNameAr: 'الاسم بالعربية (اختياري)',
  roleNameArHint:
    'يظهر بدلًا من الاسم الإنجليزي عندما تكون الشاشة بالعربية. اتركه فارغًا لإظهار الاسم الإنجليزي.',
  rank: 'الرقم الهرمي',
  rankHint: 'الأقل يعني صلاحية أكبر: 10 أعلى من 20. اترك فجوات لإضافة أدوار بينها لاحقًا.',
  activeUsers: 'المستخدمون النشطون',
  editRole: 'تعديل {name}',
  roleAdded: 'تمت إضافة {name}. حدد ما يمكنه فعله من صفحة الصلاحيات.',
  roleDeactivated: 'تم إلغاء تفعيل {name}.',
  roleReactivated: 'يمكن إعطاء {name} للأشخاص مرة أخرى.',
  deactivateRoleTitle: 'إلغاء تفعيل {name}؟',
  deactivateRoleText: 'لا يمكن إعطاء هذا الدور لأحد حتى تتم إعادة تفعيله. لا تُحذف الأدوار أبدًا.',
  roleFixed: 'ثابت',

  permissionsTitle: 'الصلاحيات',
  permissionsDescription:
    'اختر ما يمكن لكل دور فعله. يسري التغيير عند فتح الشخص للصفحة أو تحديثها. المسؤول الأعلى يستطيع فعل كل شيء دائمًا.',
  whatPeopleCanDo: 'ما يمكن للأشخاص فعله',
  permissionsSaved: 'تم حفظ الصلاحيات.',
  unsavedChanges: 'لديك تغييرات غير محفوظة.',
  discardChanges: 'تجاهل التغييرات',
  onlySuperAdmin: 'المسؤول الأعلى فقط',
  canDoFor: '{permission} للدور {role}',
  group_users: 'المستخدمون',
  group_roles: 'الأدوار',
  group_activity: 'سجل النشاط',
  'perm_users.read': 'عرض قائمة المستخدمين',
  'perm_users.create': 'إضافة مستخدمين',
  'perm_users.update': 'تعديل بيانات المستخدمين وتغيير أدوارهم',
  'perm_users.deactivate': 'إلغاء تفعيل المستخدمين وإعادة تفعيلهم',
  'perm_users.reset_password': 'إعادة تعيين كلمات المرور وفتح الحسابات المقفلة',
  'perm_users.revoke_sessions': 'تسجيل خروج المستخدمين من جميع الأجهزة',
  'perm_roles.read': 'عرض قائمة الأدوار (مطلوب لاختيار دور المستخدم)',
  'perm_roles.manage': 'إضافة الأدوار وتعديلها وتعديل الصلاحيات',
  'perm_activity.read.security': 'عرض نشاط تسجيل الدخول والأمان',
  'perm_activity.read.users': 'عرض التغييرات على المستخدمين والأدوار',
  'perm_activity.read.system': 'عرض نشاط النظام (النسخ الاحتياطي والمهام المجدولة)',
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
  'Role name or rank already in use': 'errorRoleExists',
  'Role still has active users': 'errorRoleInUse',
  'The role of this user is deactivated': 'errorRoleInactive',
  'Unknown role': 'errorUnknownRole',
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
  // The name of a role in the current language (Arabic falls back to English until it is set).
  roleLabel: (role: { name: string; nameAr: string | null }) => string;
  // Text for a key that comes from the API (permissions, groups), or the key itself if unknown.
  label: (key: string) => string;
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
      roleLabel: (role) => (language === 'ar' && role.nameAr) || role.name,
      label: (key) => (key in MESSAGES[language] ? translate(language, key as MessageKey) : key),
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
