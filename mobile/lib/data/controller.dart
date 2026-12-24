import 'package:flutter/foundation.dart';

import 'api.dart';
import 'backend.dart';
import 'models.dart';

enum LoadState { loading, ready, error }

class DataController extends ChangeNotifier {
  DataController(this.repository, {required this.onUnauthorized});

  final AreaRepository repository;
  final VoidCallback onUnauthorized;

  LoadState workflowsState = LoadState.loading;
  LoadState executionsState = LoadState.loading;
  LoadState servicesState = LoadState.loading;
  Object? workflowsError;
  Object? executionsError;
  Object? servicesError;

  List<Workflow> workflows = const [];
  List<Execution> executions = const [];
  List<ServiceConnection> services = const [];

  bool _disposed = false;

  Future<void> loadAll() =>
      Future.wait([loadWorkflows(), loadExecutions(), loadServices()]);

  Future<void> loadWorkflows() => _load<List<Workflow>>(
    fetch: repository.workflows,
    store: (value) => workflows = value,
    status: (state, error) {
      workflowsState = state;
      workflowsError = error;
    },
    hasData: workflows.isNotEmpty,
  );

  Future<void> loadExecutions() => _load<List<Execution>>(
    fetch: repository.executions,
    store: (value) => executions = value,
    status: (state, error) {
      executionsState = state;
      executionsError = error;
    },
    hasData: executions.isNotEmpty,
  );

  final Set<String> _paused = {};
  final Set<String> _localAccounts = {};

  List<ServiceConnection> _merge(List<ServiceConnection> remote) =>
      mergeServices(remote, localAccounts: _localAccounts, paused: _paused);

  Future<void> loadServices() => _load<List<ServiceConnection>>(
    fetch: () async => _merge(await repository.services()),
    store: (value) => services = value,
    status: (state, error) {
      servicesState = state;
      servicesError = error;
    },
    hasData: services.isNotEmpty,
  );

  Future<void> _load<T>({
    required Future<T> Function() fetch,
    required void Function(T value) store,
    required void Function(LoadState state, Object? error) status,
    required bool hasData,
  }) async {
    if (!hasData) {
      status(LoadState.loading, null);
      notifyListeners();
    }
    try {
      store(await fetch());
      status(LoadState.ready, null);
    } catch (error) {
      if (_isUnauthorized(error)) {
        if (!_disposed) onUnauthorized();
        return;
      }
      status(LoadState.error, error);
    }
    if (!_disposed) notifyListeners();
  }

  Future<Object?> setWorkflowEnabled(Workflow workflow, bool enabled) async {
    _replace(workflow.copyWith(enabled: enabled));
    notifyListeners();
    try {
      _replace(await repository.setWorkflowEnabled(workflow.id, enabled));
      if (!_disposed) notifyListeners();
      return null;
    } catch (error) {
      _replace(workflow);
      if (_isUnauthorized(error)) {
        if (!_disposed) onUnauthorized();
        return error;
      }
      if (!_disposed) notifyListeners();
      return error;
    }
  }

  /// Switching a service is kept on this device, the server has no endpoint
  /// for it yet.
  void setServiceEnabled(String id, bool enabled) {
    if (enabled) {
      _paused.remove(id);
    } else {
      _paused.add(id);
    }
    _updateService(id, (service) => service.copyWith(enabled: enabled));
  }

  ServiceConnection? _service(String id) {
    for (final service in services) {
      if (service.id == id) return service;
    }
    return null;
  }

  /// A service the server connects (Google) returns the address where the
  /// person gives access: the caller opens it in the browser. A planned
  /// service is linked with a demo account on this device and returns null.
  /// Throws when the server refuses.
  Future<Uri?> connectService(String id) async {
    if (_service(id)?.oauth ?? false) {
      try {
        return await repository.authorizationUrl(id);
      } catch (error) {
        if (_isUnauthorized(error) && !_disposed) onUnauthorized();
        rethrow;
      }
    }
    _localAccounts.add(id);
    _updateService(
      id,
      (service) => service.copyWith(
        connected: true,
        expired: false,
        account: 'demo',
      ),
    );
    return null;
  }

  /// For a service the server connects, the access is withdrawn there too
  /// (and the workflows using it are paused). Throws when the server refuses.
  Future<void> disconnectService(String id) async {
    if (_service(id)?.oauth ?? false) {
      try {
        await repository.disconnectService(id);
      } catch (error) {
        if (_isUnauthorized(error) && !_disposed) onUnauthorized();
        rethrow;
      }
      await Future.wait([loadServices(), loadWorkflows()]);
      return;
    }
    _localAccounts.remove(id);
    _paused.remove(id);
    _updateService(
      id,
      (service) => service.copyWith(
        connected: false,
        expired: false,
        enabled: true,
        account: '',
      ),
    );
  }

  void _updateService(
    String id,
    ServiceConnection Function(ServiceConnection) change,
  ) {
    services = [
      for (final service in services)
        if (service.id == id) change(service) else service,
    ];
    if (!_disposed) notifyListeners();
  }

  List<Execution> executionsOf(String workflowId) => [
    for (final execution in executions)
      if (execution.workflowId == workflowId) execution,
  ];

  void _replace(Workflow updated) {
    workflows = [
      for (final workflow in workflows)
        if (workflow.id == updated.id) updated else workflow,
    ];
  }

  bool _isUnauthorized(Object error) =>
      error is AreaApiException && error.statusCode == 401;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
