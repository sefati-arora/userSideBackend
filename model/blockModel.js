module.exports=(Sequelize,sequelize,DataTypes)=>
{
    return sequelize.define(
        "blockTable",
        {
            ...require('./core')(Sequelize,DataTypes),
            blockedBy:  
            {
                type:Sequelize.UUID,  // person get blocked from
                allowNull:true,
                references:
                {
                    model:"userTable",
                    key:"id"
                },
                onUpdate:"CASCADE",
                onDelete:"CASCADE"
            },
            blockedTo:
            {
                 type:Sequelize.UUID,  // which one 
                allowNull:true,
                references:
                {
                    model:"userTable",
                    key:"id"
                },
                onUpdate:"CASCADE",
                onDelete:"CASCADE"
            }
        },
        {
            tableName:"blockTable"
        }
    )
}