import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:auth0_flutter/auth0_flutter.dart';
import 'package:go_router/go_router.dart';
import '../../core/auth/auth_provider.dart';
import '../../app/config.dart';
import '../../app/theme.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;
  String? _error;

  late final Auth0 _auth0;

  @override
  void initState() {
    super.initState();
    _auth0 = Auth0(AppConfig.auth0Domain, AppConfig.auth0ClientId);
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _loginWithEmail() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _isLoading = true; _error = null; });
    try {
      // Try ROPC (direct email+password) first.
      // Requires: Auth0 Dashboard → App → Advanced → Grant Types → Password ✓
      final credentials = await _auth0.api.login(
        usernameOrEmail: _emailController.text.trim(),
        password: _passwordController.text,
        connectionOrRealm: 'Username-Password-Authentication',
        scopes: {'openid', 'profile', 'email', 'offline_access'},
        parameters: {'audience': AppConfig.auth0Audience},
      );
      await _applyCredentials(credentials);
    } catch (ropcError) {
      final msg = ropcError.toString().toLowerCase();
      // ROPC not enabled → fall back to Universal Login (opens browser with email pre-filled)
      final bool isGrantError = msg.contains('grant') ||
          msg.contains('unauthorized_client') ||
          msg.contains('unsupported_grant') ||
          msg.contains('missing_body_parameter') ||
          msg.contains('client_id') ||
          msg.contains('your_client_id_here');
      if (isGrantError) {
        try {
          final credentials = await _auth0
              .webAuthentication(scheme: 'koberp')
              .login(
                audience: AppConfig.auth0Audience,
                scopes: {'openid', 'profile', 'email', 'offline_access'},
                parameters: {'login_hint': _emailController.text.trim()},
              );
          await _applyCredentials(credentials);
          return;
        } catch (webError) {
          final webMsg = webError.toString();
          if (webMsg.contains('UserCancelled') || webMsg.contains('cancel')) return;
          setState(() => _error = _parseError(webMsg));
          return;
        }
      }
      setState(() => _error = _parseError(ropcError.toString()));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _applyCredentials(Credentials credentials) async {
    final user = credentials.user;
    String role = 'USER';
    const rolesKey = 'https://koberp.com/roles';
    if (user.customClaims?[rolesKey] is List) {
      final roles = user.customClaims![rolesKey] as List;
      if (roles.isNotEmpty) role = roles.first.toString();
    }
    await ref.read(authStateProvider.notifier).setAuth(
      accessToken: credentials.accessToken,
      userId: user.sub,
      email: user.email ?? '',
      name: user.name ?? user.nickname ?? '',
      picture: user.pictureUrl?.toString(),
      role: role,
      department: user.customClaims?['https://koberp.com/department']?.toString(),
    );
  }

  String _parseError(String raw) {
    final lower = raw.toLowerCase();
    if (lower.contains('wrong email or password') || lower.contains('invalid_grant') || lower.contains('wrong credentials')) {
      return 'E-posta veya şifre hatalı.';
    }
    if (lower.contains('too many attempts') || lower.contains('blocked')) {
      return 'Çok fazla başarısız deneme. Lütfen birkaç dakika bekleyin.';
    }
    if (lower.contains('network') || lower.contains('socketexception') || lower.contains('failed host lookup')) {
      return 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.';
    }
    if (lower.contains('your_client_id_here') || lower.contains('client_id')) {
      return 'Auth0 Client ID yapılandırılmamış. Lütfen --dart-define ile çalıştırın.';
    }
    if (lower.contains('timeout')) {
      return 'Sunucu yanıt vermedi. Lütfen tekrar deneyin.';
    }
    return 'Giriş başarısız. Lütfen bilgilerinizi kontrol edip tekrar deneyin.';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF1A2B4A), Color(0xFF0D1B35)],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 28),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: 48),

                  // Logo
                  Center(
                    child: Container(
                      width: 76,
                      height: 76,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.3),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      padding: const EdgeInsets.all(12),
                      child: Image.asset('assets/images/koberp_logo.png', fit: BoxFit.contain),
                    ),
                  ),

                  const SizedBox(height: 28),

                  const Center(
                    child: Text(
                      'Welcome Back',
                      style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.bold),
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Center(
                    child: Text(
                      'Sign in to continue',
                      style: TextStyle(color: Color(0xFF8BA3C4), fontSize: 14),
                    ),
                  ),

                  const SizedBox(height: 36),

                  // Error banner
                  if (_error != null) ...[
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: const Color(0xFF3D1515),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: AppTheme.danger.withValues(alpha: 0.5)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.error_outline, color: AppTheme.danger, size: 16),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_error!, style: const TextStyle(color: AppTheme.danger, fontSize: 13)),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],

                  // Email field
                  AuthFormField(
                    controller: _emailController,
                    hint: 'Email Address',
                    prefixIcon: Icons.email_outlined,
                    keyboardType: TextInputType.emailAddress,
                    validator: (v) {
                      if (v == null || v.trim().isEmpty) return 'E-posta gerekli';
                      if (!v.contains('@') || !v.contains('.')) return 'Geçerli bir e-posta girin';
                      return null;
                    },
                  ),

                  const SizedBox(height: 14),

                  // Password field
                  AuthFormField(
                    controller: _passwordController,
                    hint: 'Password',
                    prefixIcon: Icons.lock_outline,
                    obscureText: _obscurePassword,
                    suffixIcon: IconButton(
                      icon: Icon(
                        _obscurePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                        color: const Color(0xFF8BA3C4),
                        size: 20,
                      ),
                      onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                    ),
                    validator: (v) {
                      if (v == null || v.isEmpty) return 'Şifre gerekli';
                      if (v.length < 6) return 'En az 6 karakter olmalı';
                      return null;
                    },
                  ),

                  const SizedBox(height: 12),

                  // Forgot password
                  Align(
                    alignment: Alignment.centerRight,
                    child: GestureDetector(
                      onTap: () => context.push('/forgot-password'),
                      child: const Text(
                        'FORGOT PASSWORD?',
                        style: TextStyle(
                          color: Color(0xFF00BCD4),
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 28),

                  // Login button
                  SizedBox(
                    height: 52,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF7C3AED), Color(0xFF4F46E5)],
                        ),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.transparent,
                          shadowColor: Colors.transparent,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: _isLoading ? null : _loginWithEmail,
                        child: _isLoading
                            ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                            : const Text('Login', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600)),
                      ),
                    ),
                  ),

                  const SizedBox(height: 40),

                  // Sign up link
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Text("Don't have an account? ", style: TextStyle(color: Color(0xFF8BA3C4), fontSize: 14)),
                      GestureDetector(
                        onTap: () => context.push('/register'),
                        child: const Text(
                          'Sign Up',
                          style: TextStyle(color: Color(0xFF00BCD4), fontSize: 14, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 32),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ─── Shared auth form field ───────────────────────────────────────────────────

class AuthFormField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final IconData prefixIcon;
  final bool obscureText;
  final Widget? suffixIcon;
  final TextInputType keyboardType;
  final String? Function(String?)? validator;

  const AuthFormField({
    super.key,
    required this.controller,
    required this.hint,
    required this.prefixIcon,
    this.obscureText = false,
    this.suffixIcon,
    this.keyboardType = TextInputType.text,
    this.validator,
  });

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      obscureText: obscureText,
      keyboardType: keyboardType,
      style: const TextStyle(color: Colors.white, fontSize: 15),
      validator: validator,
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(color: Color(0xFF6B85A8), fontSize: 15),
        prefixIcon: Icon(prefixIcon, color: const Color(0xFF6B85A8), size: 20),
        suffixIcon: suffixIcon,
        filled: true,
        fillColor: const Color(0xFF1E3056),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFF2A4070), width: 1)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFF5B21B6), width: 1.5)),
        errorBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.danger, width: 1)),
        focusedErrorBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.danger, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      ),
    );
  }
}

