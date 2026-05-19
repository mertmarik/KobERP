import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class AuthState {
  final bool isAuthenticated;
  final bool isLoading;
  final String? accessToken;
  final String? userId;
  final String? email;
  final String? name;
  final String? picture;
  final String role;
  final String? department;

  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = true,
    this.accessToken,
    this.userId,
    this.email,
    this.name,
    this.picture,
    this.role = 'USER',
    this.department,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? accessToken,
    String? userId,
    String? email,
    String? name,
    String? picture,
    String? role,
    String? department,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      accessToken: accessToken ?? this.accessToken,
      userId: userId ?? this.userId,
      email: email ?? this.email,
      name: name ?? this.name,
      picture: picture ?? this.picture,
      role: role ?? this.role,
      department: department ?? this.department,
    );
  }
}

final secureStorageProvider = Provider<FlutterSecureStorage>((ref) {
  return const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
});

class AuthNotifier extends StateNotifier<AuthState> {
  final FlutterSecureStorage _storage;

  AuthNotifier(this._storage) : super(const AuthState()) {
    _init();
  }

  Future<void> _init() async {
    final token = await _storage.read(key: 'access_token');
    final userId = await _storage.read(key: 'user_id');
    final email = await _storage.read(key: 'user_email');
    final name = await _storage.read(key: 'user_name');
    final role = await _storage.read(key: 'user_role') ?? 'USER';
    final department = await _storage.read(key: 'user_department');

    if (token != null && userId != null) {
      state = AuthState(
        isAuthenticated: true,
        isLoading: false,
        accessToken: token,
        userId: userId,
        email: email,
        name: name,
        role: role,
        department: department,
      );
    } else {
      state = const AuthState(isAuthenticated: false, isLoading: false);
    }
  }

  Future<void> setAuth({
    required String accessToken,
    required String userId,
    required String email,
    required String name,
    String? picture,
    String role = 'USER',
    String? department,
  }) async {
    await _storage.write(key: 'access_token', value: accessToken);
    await _storage.write(key: 'user_id', value: userId);
    await _storage.write(key: 'user_email', value: email);
    await _storage.write(key: 'user_name', value: name);
    await _storage.write(key: 'user_role', value: role);
    if (department != null) {
      await _storage.write(key: 'user_department', value: department);
    }

    state = AuthState(
      isAuthenticated: true,
      isLoading: false,
      accessToken: accessToken,
      userId: userId,
      email: email,
      name: name,
      picture: picture,
      role: role,
      department: department,
    );
  }

  Future<void> logout() async {
    await _storage.deleteAll();
    state = const AuthState(isAuthenticated: false, isLoading: false);
  }
}

final authStateProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final storage = ref.watch(secureStorageProvider);
  return AuthNotifier(storage);
});
