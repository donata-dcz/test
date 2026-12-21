import 'package:flutter/material.dart';

import '../core/widgets/layout.dart';

/// Short logo screen shown while the saved settings and session are read.
class AreaSplash extends StatelessWidget {
  const AreaSplash({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: const Duration(milliseconds: 450),
          curve: Curves.easeOut,
          builder: (context, value, child) => Opacity(
            opacity: value,
            child: Transform.scale(scale: 0.94 + 0.06 * value, child: child),
          ),
          child: const AreaBrand(size: 36),
        ),
      ),
    );
  }
}
