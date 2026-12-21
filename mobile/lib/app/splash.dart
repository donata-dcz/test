import 'package:flutter/material.dart';

import '../core/widgets/layout.dart';

class AreaSplash extends StatefulWidget {
  const AreaSplash({
    super.key,
    required this.fadingOut,
    required this.onFadeOutComplete,
  });

  final bool fadingOut;
  final VoidCallback onFadeOutComplete;

  @override
  State<AreaSplash> createState() => _AreaSplashState();
}

class _AreaSplashState extends State<AreaSplash>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  bool _completed = false;

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      vsync: this,
      duration: Duration.zero,
      reverseDuration: const Duration(milliseconds: 2000),
      value: 1,
    )..addStatusListener(_onAnimationStatus);
  }

  @override
  void didUpdateWidget(covariant AreaSplash oldWidget) {
    super.didUpdateWidget(oldWidget);

    if (widget.fadingOut && !oldWidget.fadingOut) {
      _controller.reverse();
    }
  }

  void _onAnimationStatus(AnimationStatus status) {
    if (status == AnimationStatus.dismissed &&
        widget.fadingOut &&
        !_completed) {
      _completed = true;
      widget.onFadeOutComplete();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: FadeTransition(
          opacity: CurvedAnimation(
            parent: _controller,
            curve: Curves.easeInOut,
          ),
          child: const AreaBrand(size: 36),
        ),
      ),
    );
  }
}
