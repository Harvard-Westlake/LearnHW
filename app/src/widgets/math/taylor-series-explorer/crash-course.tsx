import type { ReactNode } from 'react'
import { Tex } from '../../../components/tex'

export type TaylorExercise = { exampleId: string; order: number; probeX: number }

type Lesson = {
  title: string
  exercise: TaylorExercise
  action: string
  content: ReactNode
}

const lessons: Lesson[] = [
  {
    title: 'Build a Taylor polynomial',
    exercise: { exampleId: 'exponential', order: 1, probeX: 1 },
    action: 'Try the linear approximation',
    content: <>
      <p>Start at the center <Tex tex="a" />. Match the function’s height with the constant term, its slope with the linear term, and its second derivative with the quadratic term.</p>
      <Tex display tex="P_n(x)=\sum_{k=0}^{n}\frac{f^{(k)}(a)}{k!}(x-a)^k" />
      <p>Differentiating <Tex tex="(x-a)^k" /> exactly <Tex tex="k" /> times gives <Tex tex="k!" />. Dividing by that factorial makes the derivative at the center match. The polynomials <Tex tex="P_n" /> are the partial sums of the Taylor series.</p>
      <p>Zero derivatives leave gaps in the powers, as in sine and cosine. For a polynomial, every derivative above its degree is zero and the series terminates.</p>
      <p>Load the tangent line <Tex tex="1+x" />, then click <strong>Next term</strong> to see why the quadratic term is <Tex tex="x^2/2" />.</p>
    </>,
  },
  {
    title: 'Shift the center',
    exercise: { exampleId: 'shifted-exponential', order: 2, probeX: 1.2 },
    action: 'Try the expansion at x = 1',
    content: <>
      <p>A <strong>Maclaurin series</strong> is the Taylor series centered at <Tex tex="a=0" />. At <Tex tex="a=1" />, use powers of <Tex tex="x-1" /> and take the derivatives at 1. Every derivative of <Tex tex="e^x" /> there equals <Tex tex="e" />.</p>
      <Tex display tex="P_2(x)=e\left(1+(x-1)+\frac{(x-1)^2}{2}\right)" />
      <p>Load the shifted quadratic at <Tex tex="x=1.2" />, then move the probe to <Tex tex="x=2" /> to compare how well the same polynomial fits at two distances from the center.</p>
    </>,
  },
  {
    title: 'Derive a series from one you know',
    exercise: { exampleId: 'arctangent', order: 3, probeX: 0.5 },
    action: 'Try the arctangent series',
    content: <>
      <p><strong>Substitute.</strong> Start with <Tex tex="1/(1-u)=1+u+u^2+\cdots" />. Set <Tex tex="u=-x^2" /> to get <Tex tex="1/(1+x^2)=1-x^2+x^4-\cdots" /> for <Tex tex="|x|<1" />.</p>
      <p><strong>Integrate.</strong> Integrate each term from 0 to <Tex tex="x" /> to get the arctangent series. Using <Tex tex="u=-x" /> instead gives <Tex tex="1/(1+x)" />, whose integral from 0 to <Tex tex="x" /> is <Tex tex="\ln(1+x)" />.</p>
      <Tex display tex="\arctan x=x-\frac{x^3}{3}+\frac{x^5}{5}-\cdots" />
      <p><strong>Differentiate.</strong> Differentiate the arctangent terms to recover <Tex tex="1-x^2+x^4-\cdots" />. Term-by-term differentiation and integration work inside the radius of convergence. Test the endpoints separately after each operation.</p>
      <p>In the arctangent preset, move the order slider from 3 to 5 and find where <Tex tex="x^5/5" /> came from.</p>
    </>,
  },
  {
    title: 'Expand a fractional power',
    exercise: { exampleId: 'binomial-square-root', order: 1, probeX: 0.5 },
    action: 'Try the square-root series',
    content: <>
      <p>For <Tex tex="f(x)=(1+x)^p" />, each derivative brings down another factor from the exponent. Dividing by <Tex tex="k!" /> gives the generalized binomial coefficient for <Tex tex="x^k" />.</p>
      <Tex display tex="\binom{p}{k}=\frac{p(p-1)\cdots(p-k+1)}{k!},\quad k\geq1" />
      <p>Try <Tex tex="p=1/2" /> and add the quadratic term <Tex tex="-x^2/8" />. Switch to the reciprocal square-root preset to see how <Tex tex="p=-1/2" /> changes the coefficients.</p>
      <p>Both examples converge for <Tex tex="|x|<1" />. The square-root series also converges at both endpoints. The reciprocal square-root series converges at <Tex tex="x=1" /> and diverges at <Tex tex="x=-1" />.</p>
    </>,
  },
  {
    title: 'Find where the series converges',
    exercise: { exampleId: 'geometric', order: 1, probeX: 1.2 },
    action: 'Try the geometric series at x = 1.2',
    content: <>
      <p>The geometric series <Tex tex="1+x+x^2+\cdots" /> converges for <Tex tex="|x|<1" />. At <Tex tex="x=-1" /> the partial sums alternate between 1 and 0. At <Tex tex="x=1" /> they grow without bound.</p>
      <p>Other series with radius 1 can behave differently at the endpoints. The logarithmic series for <Tex tex="\ln(1+x)" /> converges on <Tex tex="(-1,1]" />. The arctangent series converges on <Tex tex="[-1,1]" />.</p>
      <p>Add a term at <Tex tex="x=1.2" /> and watch the error grow even though <Tex tex="1/(1-x)" /> has a value there. Move the probe to <Tex tex="x=0.5" /> and add another term to see the error shrink.</p>
    </>,
  },
  {
    title: 'Bound the error with Taylor’s inequality',
    exercise: { exampleId: 'exponential', order: 2, probeX: 0.2 },
    action: 'Check the exponential error at x = 0.2',
    content: <>
      <p>If <Tex tex="|f^{(n+1)}(t)|\leq M" /> between the center <Tex tex="a" /> and the target <Tex tex="x" />, Taylor’s inequality gives a guaranteed upper bound for the absolute error.</p>
      <Tex display tex="|f(x)-P_n(x)|\leq\frac{M|x-a|^{n+1}}{(n+1)!}" />
      <p>For <Tex tex="e^x" /> at order 2, use <Tex tex="M=e^{0.2}" /> on the interval from 0 to 0.2. The <strong>guaranteed bound</strong> is <Tex tex="e^{0.2}(0.2)^3/3!" />, about 0.00163. The probe shows a <strong>measured absolute error</strong> of about 0.00140.</p>
    </>,
  },
  {
    title: 'Bound the error in an alternating series',
    exercise: { exampleId: 'arctangent', order: 3, probeX: 0.5 },
    action: 'Check the arctangent error at x = 0.5',
    content: <>
      <p>When successive nonzero terms alternate in sign and decrease in magnitude to zero, the first omitted term’s magnitude bounds the error.</p>
      <p>For <Tex tex="\arctan(0.5)" /> at order 3, the first omitted nonzero term is <Tex tex="(0.5)^5/5" />. That gives a <strong>guaranteed bound</strong> of 0.00625. The probe shows a <strong>measured absolute error</strong> of about 0.00531.</p>
    </>,
  },
]

export function TaylorCrashCourse({ onTry }: { onTry: (exercise: TaylorExercise) => void }) {
  return (
    <section className="panel taylor-course" aria-labelledby="taylor-course-heading">
      <h2 className="h3" id="taylor-course-heading">Taylor Series Crash Course</h2>
      <div className="accordion">
        {lessons.map(lesson => (
          <details className="accordion__item" key={lesson.title}>
            <summary className="accordion__trigger">{lesson.title}</summary>
            <div className="accordion__body">
              <div className="taylor-course__lesson">
                {lesson.content}
                <button type="button" className="btn btn--outline" onClick={() => onTry(lesson.exercise)}>
                  {lesson.action}
                </button>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
