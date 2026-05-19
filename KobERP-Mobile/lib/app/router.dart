import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/auth/auth_provider.dart';
import '../features/auth/login_screen.dart';
import '../features/auth/register_screen.dart';
import '../features/auth/forgot_password_screen.dart';
import '../features/shell/app_shell.dart';
import '../features/dashboard/dashboard_screen.dart';
import '../features/field_service/screens/ticket_list_screen.dart';
import '../features/field_service/screens/ticket_detail_screen.dart';
import '../features/field_service/screens/new_ticket_screen.dart';
import '../features/expense/screens/expense_list_screen.dart';
import '../features/expense/screens/new_expense_screen.dart';
import '../features/fleet/screens/fleet_screen.dart';
import '../features/stock/screens/stock_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/more/more_screen.dart';
import '../features/purchase/screens/purchase_approval_screen.dart';
import '../features/production/screens/production_screen.dart';
import '../features/project/screens/project_screen.dart';
import '../features/quality/screens/quality_screen.dart';
import '../features/chatbot/chatbot_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authStateProvider);

  return GoRouter(
    initialLocation: '/',
    redirect: (context, state) {
      final isAuthenticated = authState.isAuthenticated;
      final isLoading = authState.isLoading;
      if (isLoading) return null;
      final path = state.uri.path;
      const publicRoutes = ['/login', '/register', '/forgot-password'];
      if (!isAuthenticated && !publicRoutes.contains(path)) return '/login';
      if (isAuthenticated && publicRoutes.contains(path)) return '/';
      return null;
    },
    routes: [
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/register',
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      ShellRoute(
        builder: (context, state, child) => AppShell(child: child),
        routes: [
          GoRoute(
            path: '/',
            builder: (context, state) => const DashboardScreen(),
          ),
          GoRoute(
            path: '/tickets',
            builder: (context, state) => const TicketListScreen(),
            routes: [
              GoRoute(
                path: 'new',
                builder: (context, state) => const NewTicketScreen(),
              ),
              GoRoute(
                path: ':id',
                builder: (context, state) {
                  final id = int.parse(state.pathParameters['id']!);
                  return TicketDetailScreen(ticketId: id);
                },
              ),
            ],
          ),
          GoRoute(
            path: '/expenses',
            builder: (context, state) => const ExpenseListScreen(),
            routes: [
              GoRoute(
                path: 'new',
                builder: (context, state) => const NewExpenseScreen(),
              ),
            ],
          ),
          GoRoute(
            path: '/fleet',
            builder: (context, state) => const FleetScreen(),
          ),
          GoRoute(
            path: '/stock',
            builder: (context, state) => const StockScreen(),
          ),
          GoRoute(
            path: '/more',
            builder: (context, state) => const MoreScreen(),
          ),
          GoRoute(
            path: '/purchase',
            builder: (context, state) => const PurchaseApprovalScreen(),
          ),
          GoRoute(
            path: '/production',
            builder: (context, state) => const ProductionScreen(),
          ),
          GoRoute(
            path: '/projects',
            builder: (context, state) => const ProjectScreen(),
          ),
          GoRoute(
            path: '/quality',
            builder: (context, state) => const QualityScreen(),
          ),
          GoRoute(
            path: '/chatbot',
            builder: (context, state) => const ChatbotScreen(),
          ),
          GoRoute(
            path: '/profile',
            builder: (context, state) => const ProfileScreen(),
          ),
        ],
      ),
    ],
  );
});
