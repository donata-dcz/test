import 'package:flutter/material.dart';

import '../theme/area_theme.dart';
import '../theme/tokens.dart';

class PageHeading extends StatelessWidget {
  const PageHeading(this.text, {this.trailing, super.key});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Expanded(
          child: Semantics(
            header: true,
            child: Text(
              text,
              style: Theme.of(context).textTheme.headlineSmall,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ),
        if (trailing != null) ...[
          const SizedBox(width: 8),
          trailing!,
        ],
      ],
    );
  }
}

class SectionLabel extends StatelessWidget {
  const SectionLabel(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      header: true,
      child: Padding(
        padding: const EdgeInsets.only(top: 22, bottom: 8),
        child: Text(
          text.toUpperCase(),
          style: Theme.of(context)
              .textTheme
              .labelSmall
              ?.copyWith(letterSpacing: 0.8, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}

class Eyebrow extends StatelessWidget {
  const Eyebrow(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Padding(
        padding: const EdgeInsets.only(bottom: 7),
        child: Text(
          text.toUpperCase(),
          style: areaMono(context, size: 10).copyWith(
            letterSpacing: 1.1,
            color: context.tokens.textSecondary,
          ),
        ),
      ),
    );
  }
}

class AreaCard extends StatelessWidget {
  const AreaCard({required this.child, this.padding, super.key});

  final Widget child;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: t.card,
        border: Border.all(color: t.border),
        borderRadius: BorderRadius.circular(kRadiusCard),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(kRadiusCard - 1),
        child: Material(
          color: Colors.transparent,
          child: child,
        ),
      ),
    );
  }
}

class AreaBrand extends StatelessWidget {
  const AreaBrand({this.size = 20, super.key});

  final double size;

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    return Semantics(
      label: 'AREA',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          CustomPaint(
            size: Size(size * 1.4, size * 0.6),
            painter: _BrandMarkPainter(ring: t.text, dot: t.accentGraphic),
          ),
          SizedBox(width: size * 0.4),
          Text(
            'Area',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
              fontSize: size,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}

class _BrandMarkPainter extends CustomPainter {
  const _BrandMarkPainter({required this.ring, required this.dot});

  final Color ring;
  final Color dot;

  @override
  void paint(Canvas canvas, Size size) {
    final r = size.height / 2;
    final cy = size.height / 2;
    final stroke = Paint()
      ..color = ring
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.height * 0.16;
    canvas.drawCircle(Offset(r, cy), r - stroke.strokeWidth / 2, stroke);
    canvas.drawLine(Offset(2 * r, cy), Offset(size.width - r, cy), stroke);
    canvas.drawCircle(Offset(size.width - r, cy), r, Paint()..color = dot);
  }

  @override
  bool shouldRepaint(_BrandMarkPainter old) =>
      old.ring != ring || old.dot != dot;
}
