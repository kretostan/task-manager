interface TitleProps {
  className?: string;
}

const Title = ({ className = "text-3xl" }: TitleProps) => {
  return (
    <span className={`logo-gradient font-bold ${className}`}>TaskManager</span>
  );
};

export default Title;
